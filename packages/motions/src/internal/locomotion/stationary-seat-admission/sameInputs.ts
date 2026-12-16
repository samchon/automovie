import type { IHumanStandFoot } from "../../foot-support/IHumanStandFoot";
import type { IInputs } from "./IInputs";
import { sameInputsDigit as digit } from "./sameInputsDigit";
import { sameInputsJoint as joint } from "./sameInputsJoint";
import { sameInputsJoints as joints } from "./sameInputsJoints";
import { sameInputsList as list } from "./sameInputsList";
import { sameInputsOptional as optional } from "./sameInputsOptional";
import { sameInputsQuaternion as quaternion } from "./sameInputsQuaternion";
import { sameInputsRecord as record } from "./sameInputsRecord";
import { sameInputsRigid as rigid } from "./sameInputsRigid";
import { sameInputsTransform as transform } from "./sameInputsTransform";
import { sameInputsVector as vector } from "./sameInputsVector";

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
  const a: IInputs["clock"] = first.clock;
  const b: IInputs["clock"] = second.clock;
  const l: IInputs["lowering"] = first.lowering;
  const m: IInputs["lowering"] = second.lowering;
  return (
    vector(first.palmRoot, second.palmRoot) &&
    foot(l.stance.left, m.stance.left) &&
    foot(l.stance.right, m.stance.right) &&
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

// The same flat ankle can be reached by rolling about different sockets.
function foot(a: IHumanStandFoot, b: IHumanStandFoot): boolean {
  if (a.type === "placed")
    return b.type === "placed" &&
      vector(a.placement.ankle, b.placement.ankle) &&
      quaternion(a.placement.rotation, b.placement.rotation) &&
      vector(a.contact, b.contact);
  return b.type === "planted" &&
    a.pivot.socket === b.pivot.socket &&
    vector(a.pivot.point, b.pivot.point) &&
    Object.is(a.heading, b.heading) &&
    Object.is(a.pitch, b.pitch) &&
    Object.is(a.roll, b.roll) &&
    Object.is(a.toes, b.toes);
}
