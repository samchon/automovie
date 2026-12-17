import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";

import type { CoupledTargetDependenciesMember } from "./CoupledTargetDependenciesMember";

/**
 * Determine whether a probe can change the receiver's displayed placement.
 */
export function prepareAdjustableAncestry(
  member: CoupledTargetDependenciesMember,
): (
  bone: string,
) => boolean {
  const { joints }: IAutoMoviePhysicalProfile = member.profile;
  const links = joints.map((joint: IAutoMoviePhysicalJoint) => ({
    bone: joint.child,
    parent: joints.findIndex((other): boolean => other.child === joint.parent),
    adjustable:
      member.bones.includes(joint.child) &&
      joint.axes.some(
        (axis: IAutoMoviePhysicalJointAxis): boolean =>
          axis.maximum > axis.minimum,
      ),
  }));
  return (bone: string): boolean => {
    let at: number = links.findIndex((link): boolean => link.bone === bone);
    for (; at >= 0; at = links[at]!.parent)
      if (links[at]!.adjustable) return true;
    return false;
  };
}
