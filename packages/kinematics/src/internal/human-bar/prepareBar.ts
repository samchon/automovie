import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame as Rest } from "@automovie/human";
import type {
  IAutoMovieMotionHumanBase as Base,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose as Joint,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseKeys } from "../human-action/poseKeys";
import type { IAerialInput } from "../human-aerial/IAerialInput";
import { enteredGrips } from "../human-hanging/enteredGrips";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { supportTrajectory } from "../human-support/supportTrajectory";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import { barArc } from "./barArc";
import { barArms } from "./barArms";
import { barFeet } from "./barFeet";
import { barGrips } from "./barGrips";
import { barPosture } from "./barPosture";
import { barRoot } from "./barRoot";
import { barWindows } from "./barWindows";

export function prepareBar(
  action: IHumanAction,
  part: Support,
  rig: IRig,
  root: Frame,
  joints: readonly Joint[],
  prior: readonly Reader.IContact[],
  station?: IAerialInput["station"],
): Result<ISupportTrack, Finding, null> {
  const { row } = action;
  const { performer, interval: { end: cut } } = row;
  const fail = (kind: string, reason: string, value: string = row.action) =>
    motionFailure(
      "motion.bar",
      kind,
      value,
      "a keyed two-hand suspension",
      reason,
      ["props", "keys"],
    );
  if (!rig.skeleton || !rig.resolve || root.rotation.x || root.rotation.z)
    return fail("reference", "The bar requires an upright measured skeleton.");
  const windows = barWindows(action, part);
  if (!windows.success) return windows;
  const { start, end, grip, release, times, hands } = windows.value;
  const bound = barGrips(performer, hands, rig, root, station);
  if (!bound.success) return bound;
  const grips = bound.value;
  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  const held = grip === start
    ? enteredGrips(
        row,
        rig,
        root,
        joints,
        prior,
        Math.min(cut, release),
        (id, site) => grips.find((g) => g.subject === id && g.point === site)?.fixed,
        hands,
      )
    : undefined;
  if (held && !held.success) return held;
  const bones = held?.value.bones ??
    rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [...joints] });
  const arms = barArms(rig, grips, bones, root);
  if (!arms) return fail("reference", "The bar needs two articulated arms.");
  const share = (side: string) => hands.find(
    (c) => c.effector.type === "hand" && c.effector.side === side,
  )?.load?.share;
  if (held) {
    for (const contact of held.value.contacts) {
      const load = share(contact.part === "leftHand" ? "left" : "right");
      if (load !== undefined && load !== contact.load)
        return fail("service", "Changing an entered grip load requires a transfer law.");
      contacts.push(contact);
    }
  } else {
    const feet = barFeet(
      row,
      rig,
      bones,
      root,
      start,
      grip,
      prior,
      contacts,
      footfalls,
    );
    if (!feet.success) return feet;
    if (cut >= grip) for (const { side, subject, point } of grips) contacts.push({
      performer, action: row.action, start: grip, end: Math.min(cut, release),
      part: `${side}Hand`, kind: "grip", counterpart: subject, load: share(side) ?? 1 / grips.length,
      support: { kind: "prop", subject, point, carries: false },
    });
  }
  // A standing entry supplies the ground datum. For an entered hang,
  // an untargeted landing uses ContactWindowGround's horizontal default.
  const floor: Frame = held
    ? { ...root, position: { ...root.position, y: 0 } }
    : root;
  const authored = new Map<number, Base.ISupportKey<string>>();
  let previous: number = -Infinity;
  for (const key of part.props.keys ?? []) {
    const second = times.get(key.time);
    if (
      second === undefined ||
      !(previous < second &&
      start <= second &&
      second <= end)
    )
      return fail("timing", "Posture instants must exist and strictly increase.", key.time);
    authored.set(second, key);
    previous = second;
  }
  const events = new Map(row.instants.map((i) => [i.filmSecond, i.name]));
  events.set(start, "start").set(end, "end");
  const knots = [...new Set([start, grip, release, end, ...authored.keys()])].sort(
    (a, b) => a - b,
  );
  const entry = new Map(joints.map((joint) => [joint.bone, joint]));
  const read = barPosture(rig, joints, bones);
  const keys: {
    time: string;
    second: number;
    position: Frame["position"];
    pivot?: Frame["position"];
    stop: boolean;
    posture: NonNullable<ReturnType<typeof read>>["posture"];
  }[] = [];
  const selected = new Set<Bone>();
  const boundaries = new Set([start, grip, release, end]);
  let suspension: Frame | undefined;
  for (const second of knots) {
    const key = authored.get(second);
    const time = key ? key.time : events.get(second)!;
    const preferred = read(key ?? { time, posture: "entered" });
    if (!preferred)
      return fail("range", "Unresolved posture, tilt or joint limit at a bar key.", time);
    const { posture } = preferred;
    const standing = (second <= grip &&
      start < grip) ||
      (second >= release &&
      release < end);
    if (standing && key?.stop === false && boundaries.has(second))
      return fail("service", "A moving ground transfer needs its own landing velocity.", time);
    // A leg-only key in an established hang does not move the shoulders.
    const unchanged: boolean = !!suspension && Object.keys(posture.joints).every((
      bone,
    ) => /Leg|Foot|Toes/.test(bone) ||
      (bone.endsWith("LowerArm") && posture.joints[bone as Bone]![0] === 0));
    const frame: Frame | undefined = standing
      ? floor
      : unchanged
        ? suspension
        : barRoot(root, preferred.bones, grips);
    if (!frame)
      return fail("reach", "The keyed arms cannot span both stations.", time);
    if (
      second === start &&
      !(V.distance(frame.position, root.position) <=
      Tolerance.FILM_SITE)
    )
      return fail("support", "The first posture would move the entered root.", time);
    if (second === release && release < end) {
      const feet = barFeet(
        row,
        rig,
        preferred.bones,
        floor,
        release,
        end,
        prior,
        contacts,
        footfalls,
      );
      if (!feet.success) return feet;
    }
    if (!standing) {
      suspension = frame;
      const world = Rigid.preparePoint(frame);
      for (const name of ["soleLeft", "soleRight"]) {
        const sole = rigSite(rig, preferred.bones, name);
        if (!sole)
          return fail("reference", "Missing the sole needed to measure suspension.", name);
        if (!(world(sole.position).y > floor.position.y))
          return fail("support", "A hanging sole has not cleared the floor.", time);
      }
    }
    let pivot: Frame["position"] | undefined;
    if (grip <= second && second <= release) {
      // Both wrists must prescribe the same circle centre in world space.
      const centres = grips.map(({ side, wrist }) =>
        V.subtract(
          wrist.position,
          Q.rotateVector(
            root.rotation,
            preferred.bones[Index[`${side}LowerArm`]]!.worldPosition,
          ),
        ),
      );
      if (V.equals(centres[0]!, centres[1]!)) pivot = centres[0];
      const fitted = arms.fit(
        frame,
        preferred.pose,
        preferred.bones,
        row.action,
      );
      if (!fitted.success) return fitted;
      for (const j of fitted.value.joints) {
        if (entry.get(j.bone) === j) continue;
        const rest = Rest[j.bone];
        posture.joints[j.bone] = [j.flexion ?? rest?.flexion?.neutral ?? 0,
          j.abduction ?? rest?.abduction?.neutral ?? 0, j.twist ?? rest?.twist?.neutral ?? 0];
      }
    }
    for (const bone of Object.keys(posture.joints) as Bone[])
      selected.add(bone);
    keys.push({
      time,
      second,
      position: frame.position,
      pivot,
      stop: key?.stop ?? boundaries.has(second),
      posture,
    });
  }
  for (const key of keys) for (const bone of selected) {
    const rest = Rest[bone], joint = entry.get(bone);
    key.posture.joints[bone] ??= [joint?.flexion ?? rest?.flexion?.neutral ?? 0,
      joint?.abduction ?? rest?.abduction?.neutral ?? 0, joint?.twist ?? rest?.twist?.neutral ?? 0];
    if ((key.second <= grip && start < grip ||
      key.second >= release && release < end) &&
        /Leg|Foot|Toes|hips/.test(bone) && key.posture.joints[bone]!.some((
          v,
          i,
        ) =>
          v !== keys[0]!.posture.joints[bone]![i]))
      return fail("service", "Changing the planted legs requires a separate foot fit.", key.time);
  }
  const instants = [
    ...row.instants,
    { name: "start", filmSecond: start },
    { name: "end", filmSecond: end },
  ];
  const body = poseKeys(
    { instants },
    { keys, frame: "entry" },
    root,
    joints,
    selected,
  );
  const path = supportTrajectory(keys, []);
  if (
    !body ||
    !path ||
    [...body.rates.values()].some((rate) => !(rate <= Number.MAX_VALUE))
  )
    return fail("timing", "The bar motion cannot be represented on the action clock.");
  const arcs = keys.slice(1).map((key, i) => barArc(keys[i]!, key));
  const fallback = path.at;
  const trajectory = arcs.some(Boolean) ? function arcAt(
    second: number,
    left: boolean,
  ) {
    let lo = 0, hi = keys.length - 1;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (keys[mid]!.second <= second) lo = mid;
      else hi = mid - 1;
    }
    const arc = arcs[lo];
    return arc && keys[lo]!.second < second ? arc(second) : fallback(second, left);
  } : fallback;
  return { success: true, value: {
    contacts, footfalls, knots: [...knots.filter((t) => t < cut), cut],
    at(second, left): ITravelPose {
      const sample = body.read(second, left);
      const { position, velocity } = trajectory(second, left);
      const frame: Frame = { position, rotation: root.rotation };
      const loaded = (second > grip || (second === grip && !left)) &&
        (second < release || (second === release && (left || release === end)));
      return { root: frame, joints: sample.joints, limbs: loaded ? arms.goals(frame) : {},
        velocity, angularVelocity: sample.angularVelocity! };
    },
  } };
}

type Support = Extract<IHumanAction.Part, { type: "support" }>;
