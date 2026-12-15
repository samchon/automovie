import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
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
 * Parameter turn: The same rotation already computed for a swept probe box.
 * Returns: The reader, at the point at `next`, world metres, of the point at
 * `now`, world metres, and the rotation carrying a direction with it.
 */
export function prepareRelativeHumanArmShape(
  now: IAutoMovieMotionHumanArmGeometry.IShape,
  next: IAutoMovieMotionHumanArmGeometry.IShape,
  turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    now.pose.rotation,
    AutoMovieCoreQuaternion.inverse(next.pose.rotation),
  ),
): (point: IAutoMovieVector3) => IHumanRelativePlace {
  return (point: IAutoMovieVector3): IHumanRelativePlace => ({
    point: AutoMovieCoreVector3.add(
      now.pose.position,
      AutoMovieCoreQuaternion.rotateVector(
        turn,
        AutoMovieCoreVector3.subtract(point, next.pose.position),
      ),
    ),
    turn,
  });
}
