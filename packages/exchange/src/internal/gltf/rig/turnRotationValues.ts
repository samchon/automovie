import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Multiplies every quaternion of a rotation track by constants on both sides.
 *
 * The product is linear in each stored quaternion, so cubic-spline tangents
 * transform like the keys. Constant unit factors also leave slerp unchanged
 * between transformed keys.
 */
export function turnRotationValues(
  values: readonly number[],
  left: IAutoMovieQuaternion,
  right: IAutoMovieQuaternion,
): number[] {
  const turned: number[] = [];
  for (let at: number = 0; at < values.length; at += 4) {
    const { x, y, z, w }: IAutoMovieQuaternion =
      AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.multiply(left, {
          x: values[at]!,
          y: values[at + 1]!,
          z: values[at + 2]!,
          w: values[at + 3]!,
        }),
        right,
      );
    turned.push(x, y, z, w);
  }
  return turned;
}
