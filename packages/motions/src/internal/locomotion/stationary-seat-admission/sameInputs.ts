import type {
  IAutoMovieHumanDigitGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IInputs } from "./IInputs";

/**
 * Whether two seated arm admissions read the same inputs, so the earlier
 * admitted path replays exactly.
 *
 * Numbers compare by `Object.is`: a signed zero or a rounding difference is
 * another input. Absent and undefined optional fields are the same input.
 *
 * @param first The earlier admission's inputs.
 * @param second This admission's inputs.
 * @returns Whether every declared field is equal.
 */
export function sameInputs(first: IInputs, second: IInputs): boolean {
  const a = first.clock;
  const b = second.clock;
  const l = first.lowering;
  const m = second.lowering;
  return (
    Object.is(a.descent, b.descent) &&
    Object.is(a.contact, b.contact) &&
    Object.is(a.duration, b.duration) &&
    a.stretches === b.stretches &&
    Object.is(a.tempo, b.tempo) &&
    vector(l.start, m.start) &&
    vector(l.goal, m.goal) &&
    vector(l.feet.left, m.feet.left) &&
    vector(l.feet.right, m.feet.right) &&
    vector(l.crossing, m.crossing) &&
    l.crossed === m.crossed &&
    Object.is(l.yaw, m.yaw) &&
    Object.is(l.turn, m.turn) &&
    Object.is(l.peak, m.peak) &&
    Object.is(l.final.pitch, m.final.pitch) &&
    joints(l.final.joints, m.final.joints) &&
    list(first.supports, second.supports, (p, q) => Object.is(p.height, q.height) && optional(p.frame, q.frame, rigid)) &&
    Object.is(first.armrests.yaw, second.armrests.yaw) &&
    optional(first.armrests.left, second.armrests.left, vector) &&
    optional(first.armrests.right, second.armrests.right, vector) &&
    first.pose.skeleton === second.pose.skeleton &&
    optional(first.pose.root ?? undefined, second.pose.root ?? undefined, transform) &&
    list(first.pose.joints, second.pose.joints, joint) &&
    Object.is(first.pose.compression, second.pose.compression) &&
    Object.is(first.palm.yaw, second.palm.yaw) &&
    Object.is(first.palm.pitch, second.palm.pitch) &&
    Object.is(first.palm.roll, second.palm.roll) &&
    joints(first.palm.joints, second.palm.joints) &&
    optional(
      first.palm.rotation,
      second.palm.rotation,
      (p, q) => vector(p.about, q.about) && quaternion(p.turn, q.turn) && p.planted === q.planted,
    ) &&
    optional(first.palm.digits, second.palm.digits, (p, q) => record(p, q, digit)) &&
    Object.is(first.palm.compression, second.palm.compression)
  );
}

const vector = (p: IAutoMovieVector3, q: IAutoMovieVector3): boolean =>
  Object.is(p.x, q.x) && Object.is(p.y, q.y) && Object.is(p.z, q.z);

const quaternion = (p: IAutoMovieQuaternion, q: IAutoMovieQuaternion): boolean =>
  Object.is(p.x, q.x) && Object.is(p.y, q.y) && Object.is(p.z, q.z) && Object.is(p.w, q.w);

const rigid = (p: IAutoMovieRigidTransform, q: IAutoMovieRigidTransform): boolean =>
  vector(p.position, q.position) && quaternion(p.rotation, q.rotation);

const transform = (p: IAutoMovieTransform, q: IAutoMovieTransform): boolean =>
  vector(p.translation, q.translation) && quaternion(p.rotation, q.rotation) && vector(p.scale, q.scale);

const joint = (p: IAutoMovieJointPose, q: IAutoMovieJointPose): boolean =>
  p.bone === q.bone && Object.is(p.flexion, q.flexion) && Object.is(p.abduction, q.abduction) && Object.is(p.twist, q.twist);

const digit = (p: IAutoMovieHumanDigitGoal, q: IAutoMovieHumanDigitGoal): boolean =>
  vector(p.point, q.point) &&
  optional(p.normal, q.normal, vector) &&
  p.surface === q.surface &&
  p.slide === q.slide &&
  p.on === q.on &&
  p.contact === q.contact;

const joints = (p: IAutoMovieMotionHumanPosture["joints"], q: IAutoMovieMotionHumanPosture["joints"]): boolean =>
  record(p, q, (u, v) => Object.is(u[0], v[0]) && Object.is(u[1], v[1]) && Object.is(u[2], v[2]));

function optional<T>(p: T | undefined, q: T | undefined, equal: (p: T, q: T) => boolean): boolean {
  return p === undefined || q === undefined ? p === q : equal(p, q);
}

function list<T>(p: readonly T[], q: readonly T[], equal: (p: T, q: T) => boolean): boolean {
  return p.length === q.length && p.every((value: T, i: number): boolean => equal(value, q[i]!));
}

function record<Key extends string, T>(
  p: Partial<Record<Key, T>>,
  q: Partial<Record<Key, T>>,
  equal: (p: T, q: T) => boolean,
): boolean {
  const keys = new Set<Key>([...(Object.keys(p) as Key[]), ...(Object.keys(q) as Key[])]);
  for (const key of keys) if (!optional(p[key], q[key], equal)) return false;
  return true;
}
