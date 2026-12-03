import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/*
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
    AutoMovieEngineVector3.subtract(
      point,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(posture),
        rest,
      ),
    );
}
