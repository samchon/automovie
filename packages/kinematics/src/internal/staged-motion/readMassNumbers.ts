import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Evaluate a vector of a common mass and its change per second.
 *
 * @param numbers Six numbers for each axis: four of a cubic, then those of `exp(w u)` and
 *   `exp(-w u)`.
 * @param w The exponent, per second.
 * @param u Seconds since the begin of the record.
 */
export function readMassNumbers(
  numbers: Float64Array,
  w: number,
  u: number,
): { readonly value: IAutoMovieVector3; readonly rate: IAutoMovieVector3 } {
  const grown: number = w === 0 ? 1 : AutoMovieGeometryMath.exp(w * u);
  const read = (axis: number): readonly [value: number, rate: number] => {
    const [k0, k1, k2, k3, k4, k5] = numbers.subarray(6 * axis, 6 * axis + 6);
    const [rising, falling] = [k4! * grown, k5! / grown];
    return [
      ((k3! * u + k2!) * u + k1!) * u + k0! + rising + falling,
      (3 * k3! * u + 2 * k2!) * u + k1! + w * (rising - falling),
    ];
  };
  const [x, y, z] = [read(0), read(1), read(2)];
  return {
    value: { x: x[0], y: y[0], z: z[0] },
    rate: { x: x[1], y: y[1], z: z[1] },
  };
}
