import type {
  IAutoMovieQuaternion,
  IAutoMovieTravelMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { compose } from "../matrix/matrix4/compose";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";

/*
 * The element-local displacement one moving member carries at one value.
 */
export function travelDelta(motion: IAutoMovieTravelMotion, value: number): number[] {
  const axis: IAutoMovieVector3 = normalize(motion.axis);
  const unit: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
  if (motion.kind === "prismatic")
    return compose(
      scale(axis, value),
      { x: 0, y: 0, z: 0, w: 1 },
      unit,
    );
  const sine: number = Math.sin(value / 2);
  const rotation: IAutoMovieQuaternion = {
    x: axis.x * sine,
    y: axis.y * sine,
    z: axis.z * sine,
    w: Math.cos(value / 2),
  };
  // Turning about a pivot is a turn about the origin plus the offset that puts
  // the pivot back where it was.
  return compose(
    subtract(
      motion.pivot,
      rotateVector(rotation, motion.pivot),
    ),
    rotation,
    unit,
  );
}
