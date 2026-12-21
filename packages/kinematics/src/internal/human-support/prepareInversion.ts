import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IStanceKey } from "../human-stance/IStanceKey";
import { prepareStanceFit } from "../human-stance/prepareStanceFit";
import { prepareStanceJoints } from "../human-stance/prepareStanceJoints";
import { prepareStanceSpan } from "../human-stance/prepareStanceSpan";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IBearing } from "./IBearing";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import type { supportPosture } from "./supportPosture";

interface IKey {
  time: string;
  second: number;
  posture: NonNullable<ReturnType<typeof supportPosture>>;
}

/** Transfer support between the soles and palms without changing the entered heading reference. */
export function prepareInversion(
  input: ISupportInput, bearings: readonly IBearing[], keys: readonly IKey[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, root, rig } = input;
  const { action, performer } = row;
  const start = row.interval.start;
  const selected = new Set<Bone>();
  const place = Rigid.prepareCompose(root);
  const tasks = bearings.map((bearing) => {
    for (let bone = rig.sites.get(bearing.site)?.bone; bone && bone !== "hips"; bone = rig.parents.get(bone) ?? undefined)
      selected.add(bone);
    const target = bearing.frame ?? {
      position: place(rigSite(rig, input.bones, bearing.site)!).position,
      rotation: root.rotation,
    };
    return { bearing, target };
  });
  for (const key of keys) for (const bone of Object.keys(key.posture.joints) as Bone[]) selected.add(bone);
  const model = prepareStanceJoints(input, selected);
  const fit = prepareStanceFit(input, model, root.position.y);
  const span = prepareStanceSpan(rig, root, model, fit, Sampling.prepareMinimumJerk());
  const spans: ((second: number) => ITravelPose)[] = [];
  const knots = keys.map((key) => key.second);
  let previous: IStanceKey | undefined;
  let prior: number[] | undefined;
  for (const { second, posture, time } of keys) {
    const active = tasks.filter(({ bearing: b }) => b.start <= second && second <= b.end);
    const held = active.filter(({ bearing: b }) => b.start < second);
    const { pitch, roll, yaw, joints } = posture;
    const preferred = model.angles(pitch, roll, joints, true);
    const seed = preferred.slice();
    // The two planted palms admit several wrist branches. Carry the previous
    // correction through a double hold while applying the authored change.
    if (previous && prior && active.length === 2 && held.length === 2 &&
        held.every(({ bearing }) => bearing.part.endsWith("Hand")))
      for (let i = 2; i < seed.length; i++) seed[i] = previous.x[i]! + seed[i]! - prior[i]!;
    const solved = fit(active, yaw, seed, seed, second === start, false);
    if (!solved.accepted)
      return motionFailure("motion.support", "service", time, "reachable palm and sole stations",
        "The constrained posture misses " + solved.where + " by " + solved.miss + " metres.", ["props", "keys"]);
    const current = { second, position: solved.root.position, yaw, x: solved.x };
    if (previous) {
      const curve = span(previous, current, held);
      if (!curve)
        return motionFailure("motion.support", "service", time, "continuous planted contact",
          "The inversion cannot retain its common bearings.", ["props", "keys"]);
      spans.push(curve);
    }
    previous = current;
    prior = preferred;
  }
  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  for (const { bearing, target } of tasks) {
    const { part, region, start: on, end } = bearing;
    const foot = part === "leftFoot" || part === "rightFoot";
    contacts.push(bearing.inherited ? { ...bearing.inherited, end } : {
      performer, action, part, region, start: on, end, counterpart: null,
      support: bearing.support ?? { kind: "ground", height: root.position.y },
      kind: foot ? "plant" : "bear",
      socket: foot ? { type: "point", point: rig.sites.get(bearing.site)!.frame.position } : undefined,
    });
    if (foot && on > start && on <= row.interval.end)
      footfalls.push({ performer, foot: part, filmSecond: on, point: target.position,
        id: JSON.stringify([performer, action, row.occurrence.path, row.occurrence.iterations, "support", part, on]),
        velocity: { x: 0, y: 0, z: 0 } });
  }
  function at(second: number, left: boolean): ITravelPose {
    let lo = 0, hi = spans.length;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (knots[mid]! < second || (!left && knots[mid] === second)) lo = mid;
      else hi = mid;
    }
    return spans[lo]!(second);
  }
  return { success: true, value: { contacts, footfalls, knots, at } };
}
