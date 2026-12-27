import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigPose,
} from "@automovie/interface";

import type { INumberedRig } from "./INumberedRig";
import type { IRigPoseFault } from "./IRigPoseFault";
import { inspectRigPose } from "./inspectRigPose";
import { prepareRigNumbers } from "./prepareRigNumbers";

/**
 * Tell every value of a pose that the rig does not take as it is, with what counts instead, and
 * before them a rotation of the root that is not of unit length.
 *
 * The pose is drawn in any case. Of two values for one coordinate the last one is read.
 *
 * @param numberOf The reader of the names of this rig. Whoever checks many poses hands it on.
 */
export function checkRigPose(
  rig: INumberedRig,
  pose: Pick<IAutoMovieRigPose, "values"> & Partial<Pick<IAutoMovieRigPose, "root">>,
  numberOf: (name: IAutoMovieRigCoordinate) => number = prepareRigNumbers(
    rig.coordinates,
  ),
): readonly IRigPoseFault[] {
  return inspectRigPose(rig, pose, numberOf).faults;
}
