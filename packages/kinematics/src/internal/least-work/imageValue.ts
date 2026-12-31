import { signedValue } from "../staging-reading/signedValue";

/**
 * Map a signed coordinate through a rig symmetry. A reflected direction
 * reverses nonzero displacement. At the origin keep the sign supplied by
 * the declaration so the map does not introduce a new negative zero.
 */
export function imageValue(factor: number, value: number): number {
  return signedValue(factor, value);
}
