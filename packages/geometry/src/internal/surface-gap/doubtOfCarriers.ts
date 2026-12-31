import { length } from "../vectors/vector3/length";
import type { ISurfaceCarrier } from "./ISurfaceCarrier";

/**
 * Bound by how much rounding puts off the difference of two squared lengths.
 *
 * Each vector is off by its error, and a place just beside a face or an edge by twice that. The last term
 * holds the roundings of the coefficients and of the roots.
 */
export function doubtOfCarriers(one: ISurfaceCarrier, other: ISurfaceCarrier): number {
  const size: number = Math.max(
    length(one.start) + length(one.along), length(other.start) + length(other.along),
  );
  const error: number = one.error + other.error;
  return 2 * size * error + 4 * error * error + 64 * Number.EPSILON * size * size;
}
