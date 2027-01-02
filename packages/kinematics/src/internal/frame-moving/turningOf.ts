import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Turning speed of an attitude in degrees per second, from its four numbers and their
 * rates, in the axes in which the attitude is stated.
 *
 * The numbers need no unit length. The part of the rates along them changes that length
 * alone, and the vector part of the product leaves it out by itself.
 *
 * @param rotation The normalized copy of the attitude used for the frame.
 */
export function turningOf(
  attitude: IAutoMovieQuaternion,
  rotation: IAutoMovieQuaternion,
  rates: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const length: number = Math.sqrt(
    AutoMovieGeometryQuaternion.dot(attitude, attitude),
  );
  const product: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    {
      x: rates.x / length,
      y: rates.y / length,
      z: rates.z / length,
      w: rates.w / length,
    },
    AutoMovieGeometryQuaternion.inverse(rotation),
  );
  const twice: number = AutoMovieGeometryMath.degrees(2);
  return { x: twice * product.x, y: twice * product.y, z: twice * product.z };
}
