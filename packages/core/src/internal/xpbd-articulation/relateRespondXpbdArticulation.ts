import type { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import type { IXpbdJointRelation } from "../xpbd-joint/IXpbdJointRelation";
import { readXpbdJointAnchor } from "../xpbd-joint/readXpbdJointAnchor";

/**
 * A joint's relation at the present poses.
 */
export function relateRespondXpbdArticulation(
  joint: AutoMovieCoreXpbdJoint,
): IXpbdJointRelation {
  return {
    relative: joint.relation(),
    gap: subtractVector3(
      readXpbdJointAnchor(joint.child, joint.childFrame().position),
      readXpbdJointAnchor(joint.parent, joint.parentFrame().position),
    ),
  };
}
