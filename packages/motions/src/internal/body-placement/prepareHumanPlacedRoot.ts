import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";

/**
 * The root that puts a point of the resting body at a world point under a
 * posture's turn.
 * Parameter rest: The point in the resting body's frame, as `IHumanBody.rest`
 * gives a joint.
 * Returns: The reader of the root from the heading, the pitch and the roll, and
 * where the point must stand, world metres.
 */
export function prepareHumanPlacedRoot(
  rest: IAutoMovieVector3,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">,
  point: IAutoMovieVector3,
) => IAutoMovieVector3 {
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 =>
    AutoMovieCoreVector3.subtract(
      point,
      AutoMovieCoreQuaternion.rotateVector(
        humanPostureHeading(posture),
        rest,
      ),
    );
}
