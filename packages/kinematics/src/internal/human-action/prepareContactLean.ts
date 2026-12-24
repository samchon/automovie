import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { handSite } from "../human-goals/handSite";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { fixedResponsePoint } from "./fixedResponsePoint";
import { poseCurve } from "./poseCurve";

/** Freeze the direction of a partner's hand at the instant it lands.
 * The contact names the same point on both bodies. Read the receiving
 * material once to avoid a cycle between its lean and the hand's live IK.
 */
export function prepareContactLean(
  action: IHumanAction,
  part: Extract<IHumanAction.Part, { type: "trunkLean" }>,
  actions: readonly IHumanAction[],
  rig: IRig,
  root: Frame,
  entered: readonly IAutoMovieJointPose[],
  sources?: ReadonlyMap<string, Reader.ISubject>,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row } = action;
  const { toward, share, angle, shift = 0, rise, fall, peak = 1, within, prepares } = part.props;
  const fail = (reason: string) => motionFailure(
    "motion.trunk",
    "service",
    row.action,
    "a frozen standing response at a measured hand contact",
    reason,
  );
  if (part.props.recoil !== undefined || toward?.type !== "target" ||
      toward.track === "live" || toward.most !== undefined ||
      share !== "hips" || within?.length || prepares || row.entryBase !== "standing" ||
      typeof angle !== "number" || angle <= 0 || angle >= 90 || typeof shift !== "number" ||
      typeof peak !== "number" || peak < 0 || peak > 1 ||
      typeof rise !== "object" || typeof fall !== "object" || !rig.skeleton || !rig.resolve)
    return fail("The direction or stance requires a different lean law.");
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const start = times.get(part.props.start), end = times.get(part.props.end);
  const full = times.get(rise.end), release = times.get(fall.start);
  if (start !== row.entry || times.get(rise.start) !== start || end === undefined || times.get(fall.end) !== end ||
      full === undefined || release === undefined || start >= full || full > release || release >= end)
    return fail("The response needs an ordered arrival, hold and recovery.");
  const target = toward.target;
  const fixed = fixedResponsePoint(target);
  if (!fixed && (target.type !== "site" || !target.entity || target.along))
    return fail("The response needs a world point or a placed partner contact.");
  let name: string | undefined;
  let pull: Frame | undefined;
  if (target.type === "site") for (const partner of actions) {
    if (
      partner.row.performer !== target.entity ||
      partner.row.entry > start ||
      partner.row.interval.end < start
    )
      continue;
    for (const reach of partner.parts) {
      if (reach.type === "gripOn") {
        const grip = reach.props;
        if (grip.target.type !== "site" || grip.target.entity !== row.performer || grip.target.along ||
            grip.offset || grip.take || handSite(grip.side) !== target.site ||
            partner.row.instants.find((time) => time.name === grip.time)?.filmSecond !== start) continue;
        if (name) return fail("Two contacts claim the reacting site.");
        // The force of a pull follows the line between standing actors.
        // The local radius of the gripped arm points sideways even when
        // the partner pulls straight ahead.
        pull = sources?.get(partner.row.performer)?.root;
        if (!pull || actions.some((item) => item.row.performer === partner.row.performer &&
            item.row.entry < start && (item.travel || item.aerial || item.tumble)))
          return fail("The moving gripper has no fixed stance at contact.");
        name = grip.target.site;
        continue;
      }
      if (reach.type !== "reachArm") continue;
      const stage = reach.props.stages[0];
      if (stage?.type !== "goal" || !stage.touch || stage.goal.offset || stage.goal.effector.type !== "hand" ||
          handSite(reach.props.side, stage.goal.effector.surface) !== target.site ||
          stage.goal.target.type !== "site" || stage.goal.target.entity !== row.performer || stage.goal.target.along ||
          partner.row.instants.find((time) => time.name === stage.start)?.filmSecond !== start) continue;
      if (name) return fail("Two contacts claim the reacting site.");
      name = stage.goal.target.site;
    }
  }
  const site = name && rig.sites.get(name);
  if (!fixed && !site)
    return fail("The partner has no matching hand contact on the entered body.");
  const bones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [...entered],
  });
  const bone = site && bones[Index[site.bone]], hips = bones[Index.hips];
  const local = fixed
    ? Rigid.prepareLocalPoint(root)(fixed)
    : site && bone && Rigid.preparePoint(Rigid.bone(bone))(site.frame.position);
  if (!local || !hips)
    return fail("The material or pelvis has no entered frame.");
  const d = pull
    ? Rigid.prepareRelative(root)(pull).position
    : V.subtract(local, hips.worldPosition);
  if (Math.hypot(d.x, d.z) <= 0)
    return fail("The contact lies on the hip axis.");
  const direction = V.normalize({ x: d.x, y: 0, z: d.z });
  const axis = { x: direction.z, y: 0, z: -direction.x };
  const amount = (toward.away ? -1 : 1) * peak;
  const turn = Q.prepareAxisAngle(axis);
  const travel = V.scale(direction, shift * amount);
  const spin = V.scale(axis, angle * amount * Q.DEG2RAD);
  const world = Rigid.prepareCompose(root);
  const legs: { hip: Vector; foot: Vector; length: number; goal: IAutoMovieHumanLimbGoal }[] = [];
  for (const side of ["left", "right"] as const) {
    const hip = bones[Index[`${side}UpperLeg`]], knee = bones[Index[`${side}LowerLeg`]], foot = bones[Index[`${side}Foot`]];
    if (!hip || !knee || !foot) return fail("A planted leg is incomplete.");
    const length = V.distance(hip.worldPosition, knee.worldPosition) +
      V.distance(knee.worldPosition, foot.worldPosition);
    const ankle = world(Rigid.bone(foot));
    const bend = Rigid.preparePoint(root)({
      ...knee.worldPosition,
      z: knee.worldPosition.z + length,
    });
    legs.push({
      hip: hip.worldPosition,
      foot: foot.worldPosition,
      length,
      goal: {
        point: ankle.position,
        rotation: ankle.rotation,
        bend,
        planted: true,
        reach: "exact" as const,
      },
    });
  }
  const pivot = V.scale(V.add(legs[0]!.hip, legs[1]!.hip), 0.5);
  for (const leg of legs) {
    const v = V.subtract(leg.hip, leg.foot);
    const arc = V.distance(leg.hip, pivot) * V.length(spin);
    if (Math.hypot(v.x, v.z) + V.length(travel) + arc >= leg.length)
      return fail("The shift exceeds the horizontal reach of a planted leg.");
  }
  const knots = [...new Set([start, full, release, end])];
  const weight = poseCurve(
    knots.map((second) => ({
      second,
      value: second === full || second === release ? 1 : 0,
    })),
    Sampling.prepareMinimumJerk(),
  );
  const limbs = { leftLeg: legs[0]!.goal, rightLeg: legs[1]!.goal };
  return { success: true, value: { contacts: [], knots, footfalls: [],
    at(second, left) {
      const { value: u, rate } = weight.at(second, left);
      const rotation = turn(angle * amount * u);
      const rotated = Q.rotateVector(rotation, pivot);
      const position = V.add(V.subtract(pivot, rotated), V.scale(travel, u));
      const velocity = V.subtract(travel, V.cross(spin, rotated));
      // Lower the pelvis by the largest reach deficit. Differentiate
      // the same active constraint to retain the vertical velocity.
      let drop = 0, slope = 0;
      for (const leg of legs) {
        const a = Q.rotateVector(rotation, leg.hip);
        const delta = V.subtract(V.add(position, a), leg.foot);
        const height = Math.sqrt(leg.length ** 2 - delta.x ** 2 - delta.z ** 2);
        const excess = delta.y - height;
        if (excess <= drop) continue;
        const v = V.add(velocity, V.cross(spin, a));
        slope = v.y + (delta.x * v.x + delta.z * v.z) / height;
        drop = excess;
      }
      return { root: world({ position: { ...position, y: position.y - drop }, rotation }),
        angularVelocity: Q.rotateVector(root.rotation, V.scale(spin, rate)),
        velocity: Q.rotateVector(root.rotation, V.scale({ ...velocity, y: velocity.y - slope }, rate)),
        limbs, joints: [] };
    },
  } };
}
