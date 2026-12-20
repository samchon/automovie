import type { IPeriodicBSplineTurns } from "./IPeriodicBSplineTurns";

/**
 * Compute the two N-by-N turn arrays for a control count, once per fit.
 *
 * Sample values and cutoff do not affect them.
 */
export function preparePeriodicBSplineTurns(
  count: number,
): IPeriodicBSplineTurns {
  const cos: Float64Array = new Float64Array(count * count);
  const sin: Float64Array = new Float64Array(count * count);
  for (let q: number = 0; q < count; q++)
    for (let k: number = 0; k < count; k++) {
      const angle: number = (2 * Math.PI * q * k) / count;
      cos[q * count + k] = Math.cos(angle);
      sin[q * count + k] = Math.sin(angle);
    }
  return { cos, sin };
}
