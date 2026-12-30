import { overflowsBinary64 } from "../../binary64/overflowsBinary64";

/** Affine interpolation with a weighted sum for opposite extreme endpoints. */
export function mixCoordinate(a: number, b: number, t: number): number {
  const difference: number = b - a;
  // The difference can overflow even when the interpolated value fits.
  return overflowsBinary64(difference)
    ? (1 - t) * a + t * b
    : a + difference * t;
}
