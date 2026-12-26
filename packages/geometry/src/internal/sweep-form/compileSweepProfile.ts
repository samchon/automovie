import type { IAutoMovieSweep } from "@automovie/interface";

import { interpolateMonotone } from "../monotone-cubic/interpolateMonotone";

/**
 * Compile a positive radius or scale over the full spine.
 *
 * The curve stays between the values of its neighbouring knots, so it is positive as they are.
 */
export function compileSweepProfile(
  entries: readonly IAutoMovieSweep.IKnot[],
  what: string,
): (u: number) => number {
  if (
    entries.length < 2 ||
    entries[0]!.at !== 0 ||
    entries[entries.length - 1]!.at !== 1
  )
    throw new Error(`${what} must span the spine from at 0 to at 1`);
  entries.forEach((knot: IAutoMovieSweep.IKnot): void => {
    if (!Number.isFinite(knot.value) || knot.value <= 0)
      throw new Error(`${what} values must be positive`);
  });
  return interpolateMonotone({
    knots: entries.map((knot: IAutoMovieSweep.IKnot): number => knot.at),
    values: entries.map((knot: IAutoMovieSweep.IKnot): number => knot.value),
  });
}
