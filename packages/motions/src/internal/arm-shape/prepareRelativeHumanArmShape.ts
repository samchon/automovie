import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanRelativePlace } from "../arm-trajectory/clearance/IHumanRelativePlace";

/**
 * A point carried from one placement of a shape into another's world frame,
 * holding its coordinates relative to that shape. Both placements must
 * describe the same rigid collider.
 * Parameter now: The reference placement.
 * Parameter next: The placement the point is read against.
 * Returns: The reader, at the point at `next`, world metres, of the point at
 * `now`, world metres, and the rotation carrying a direction with it.
 */
export function prepareRelativeHumanArmShape(
  now: IAutoMovieMotionHumanArmGeometry.IShape,
  next: IAutoMovieMotionHumanArmGeometry.IShape,
): (point: IAutoMovieVector3) => IHumanRelativePlace {
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    now.pose.rotation,
    AutoMovieEngineQuaternion.inverse(next.pose.rotation),
  );
  return (point: IAutoMovieVector3): IHumanRelativePlace => ({
    point: AutoMovieEngineVector3.add(
      now.pose.position,
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(point, next.pose.position),
      ),
    ),
    turn,
  });
}
