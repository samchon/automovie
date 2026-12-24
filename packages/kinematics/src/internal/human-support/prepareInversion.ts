import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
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
import { prepareInversionFlight } from "./prepareInversionFlight";
import type { supportPosture } from "./supportPosture";

/** Transfer support between the soles and palms without changing the entered heading reference. */
export function prepareInversion(
  input: ISupportInput, bearings: readonly IBearing[], keys: readonly IKey[],
  flights: readonly Reader.IAction["interval"][],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, root, rig } = input;
  const { action, performer } = row;
  const start = row.interval.start;
  const selected = new Set<Bone>();
  const place = Rigid.prepareCompose(root);
  const tasks = bearings.map((bearing) => {
    for (
      let bone = rig.sites.get(bearing.site)?.bone;
      bone && bone !== "hips";
      bone = rig.parents.get(bone) ?? undefined
    )
      selected.add(bone);
    const target = bearing.frame ?? {
      position: place(rigSite(rig, input.bones, bearing.site)!).position,
      rotation: root.rotation,
    };
    return { bearing, target };
  });
  for (const key of keys)
    for (
    const bone of
    Object.keys(key.posture.joints) as Bone[]
  )
    selected.add(bone);
  const model = prepareStanceJoints(input, selected);
  const fit = prepareStanceFit(input, model, root.position.y);
  const span = prepareStanceSpan(
    rig,
    root,
    model,
    fit,
    Sampling.prepareMinimumJerk(),
  );
  const spans: ((second: number) => ITravelPose)[] = [];
  const knots = keys.map((key) => key.second);
  const apices: number[] = [];
  const impacts = new Map<number, ITravelPose>();
  let previous: (IStanceKey & { rotation: Frame["rotation"] }) | undefined;
  let prior: number[] | undefined;
  for (const { second, posture, time } of keys) {
    const active = tasks.filter(
      ({ bearing: b }) => b.start <= second && second <= b.end,
    );
    const held = active.filter(({ bearing: b }) => b.start < second);
    const { pitch, roll, yaw, joints } = posture;
    const preferred = model.angles(pitch, roll, joints, second !== start);
    const seed = preferred.slice();
    // The two planted palms admit several wrist branches. Carry the previous
    // forearm and wrist correction through a double hold. The shoulders
    // must still follow the authored launch, not the previous fold.
    if (previous && prior && active.length === 2 && held.length === 2 &&
        held.every(({ bearing }) => bearing.part.endsWith("Hand")))
      for (const link of model.links)
        if (link.bone.endsWith("Hand") || link.bone.endsWith("LowerArm"))
          for (let i = link.from; i < link.from + link.active.length; i++)
            seed[i] = previous.x[i]! + seed[i]! - prior[i]!;
    const solved = fit(active, yaw, seed, seed, second === start, false);
    if (!solved.accepted)
      return motionFailure("motion.support", "service", time, "reachable palm and sole stations",
        "The constrained posture misses " + solved.where + " by " + solved.miss + " metres.", ["props", "keys"]);
    const current = { second, ...solved.root, yaw, x: solved.x };
    if (previous && !held.length) {
      const flight = flights[apices.length];
      const curve = flight && flight.start === previous.second && flight.end === second &&
        prepareInversionFlight(input, model, previous, current);
      if (!curve)
        return motionFailure("motion.support", "service", time, "a ballistic transfer between supports",
          "The release and arrival do not resolve a conserved flight.", ["props", "flights"]);
      apices.push(curve.apex);
      impacts.set(second, curve.at(second));
      spans.push(curve.at);
    } else if (previous) {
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
    contacts.push(
      bearing.inherited
        ? { ...bearing.inherited, end }
        : {
            performer,
            action,
            part,
            region,
            start: on,
            end,
            counterpart: null,
            support: bearing.support ?? { kind: "ground", height: root.position.y },
            kind: foot ? "plant" : "bear",
            socket: foot
              ? {
                  type: "point",
                  point: rig.sites.get(bearing.site)!.frame.position,
                }
              : undefined,
          },
    );
    if (foot && on > start && on <= row.interval.end) {
      const pose = impacts.get(on);
      footfalls.push({
        performer,
        foot: part,
        filmSecond: on,
        point: target.position,
        id: JSON.stringify([
          performer,
          action,
          row.occurrence.path,
          row.occurrence.iterations,
          "support",
          part,
          on,
        ]),
        velocity: pose
          ? V.add(
              pose.velocity!,
              V.cross(
                pose.angularVelocity,
                V.subtract(target.position, pose.root.position),
              ),
            )
          : { x: 0, y: 0, z: 0 },
      });
    }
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
  return {
    success: true,
    value: {
      contacts,
      footfalls,
      airborne: flights,
      knots: apices.length ? [...knots, ...apices].sort((a, b) => a - b) : knots,
      at,
    },
  };
}

interface IKey {
  time: string;
  second: number;
  posture: NonNullable<ReturnType<typeof supportPosture>>;
}
