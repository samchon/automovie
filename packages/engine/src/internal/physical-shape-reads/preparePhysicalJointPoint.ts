import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalSupportPoint } from "./preparePhysicalSupportPoint";

export function preparePhysicalJointPoint(
  profile: IAutoMoviePhysicalProfile,
  bone: string,
): (
  targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
) => IAutoMovieVector3 {
  /*
   * Locate the actual joint anchor even when a primitive's bone origin is its
   * solid centre.
   */
  const joint: IAutoMoviePhysicalJoint | undefined = profile.joints.find(
    (candidate: (typeof profile.joints)[number]): boolean =>
      candidate.child === bone,
  );
  const point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3 =
    preparePhysicalSupportPoint(joint?.childFrame.position);
  return (
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ): IAutoMovieVector3 => {
    const pose: IAutoMovieRigidTransform | undefined = targets[bone];
    if (!pose)
      throw new Error(`Physical joint point missing segment ${bone}`);
    return point(pose);
  };
}
