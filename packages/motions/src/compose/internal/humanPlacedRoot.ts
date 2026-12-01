import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/*
 * The root that puts a point of the resting body at a world point under a
 * posture's turn.
 * Parameter posture: The heading, the pitch and the roll.
 * Parameter rest: The point in the resting body's frame, as `IHumanBody.rest`
 * gives a joint.
 * Parameter point: Where it must stand, world metres.
 * Returns: The root.
 */
export function humanPlacedRoot(
  posture: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">,
  rest: IAutoMovieVector3,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    point,
    AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(posture),
      rest,
    ),
  );
}
