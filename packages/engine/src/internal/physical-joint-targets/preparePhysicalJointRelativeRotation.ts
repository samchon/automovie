import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { inverse } from "../rotation/quaternion";
import { multiply } from "../rotation/quaternion";

export function preparePhysicalJointRelativeRotation(
  joint: IAutoMoviePhysicalJoint,
): (
  poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
) => IAutoMovieRigidTransform["rotation"] {
  /*
   * Parent-frame to child-frame rotation of one joint in a pose record, as the
   * native motor owner reads it.
   */
  const { parent, child, parentFrame, childFrame }: IAutoMoviePhysicalJoint =
    joint;
  return (
    poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ): IAutoMovieRigidTransform["rotation"] =>
    multiply(
      inverse(
        multiply(
          poses[parent]!.rotation,
          parentFrame.rotation,
        ),
      ),
      multiply(
        poses[child]!.rotation,
        childFrame.rotation,
      ),
    );
}
