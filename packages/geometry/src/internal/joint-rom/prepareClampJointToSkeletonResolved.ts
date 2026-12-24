import type {
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
} from "@automovie/interface";

import { prepareConstraintClamp } from "./prepareConstraintClamp";

/** Prepare the clamp of one bone into the range that it states. A bone without one passes unchanged. */
export function prepareClampJointToSkeletonResolved(
  bone: IAutoMovieJointPose["bone"],
  found: IAutoMovieBone | undefined,
  readRig: () => IAutoMovieJointRotationFrame | undefined,
): (joint: IAutoMovieJointPose) => IAutoMovieJointPose {
  return prepareConstraintClamp(bone, found?.constraint ?? null, readRig);
}
