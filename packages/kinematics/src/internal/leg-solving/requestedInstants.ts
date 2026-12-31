import type { IPasses } from "./IPasses";

/**
 * List the staging second that a play was asked for, or nothing where it was asked for a time.
 *
 * A fit with this second among its bends has a knot there, so it reads the movement itself on both sides
 * of it. What lies between two knots can stay open, but not what was asked.
 */
export function requestedInstants(
  { requestedSecond }: Pick<IPasses, "requestedSecond">,
): readonly number[] {
  return requestedSecond === undefined ? [] : [requestedSecond];
}
