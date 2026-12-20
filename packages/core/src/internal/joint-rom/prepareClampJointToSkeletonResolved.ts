import type {
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
} from "@automovie/interface";

import { prepareConstraintClamp } from "./prepareConstraintClamp";
import { AutoMovieGeometryJointRomOperations as SharedJointRom } from "@automovie/geometry";
const readJointRomConstraint = SharedJointRom.readJointRomConstraint;

export function prepareClampJointToSkeletonResolved(
  bone: IAutoMovieJointPose["bone"],
  found: IAutoMovieBone | undefined,
  readRig: () => IAutoMovieJointRotationFrame | undefined,
): (joint: IAutoMovieJointPose) => IAutoMovieJointPose {
  const constraint: IAutoMovieJointConstraint | null =
    readJointRomConstraint(bone, found?.constraint ?? null);
  return prepareConstraintClamp(bone, constraint, readRig);
}
