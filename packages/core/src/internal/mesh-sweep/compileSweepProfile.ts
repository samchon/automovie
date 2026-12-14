import type { IAutoMovieSweep } from "@automovie/interface";

import { interpolateSpline } from "./interpolateSpline";

/** Compile a positive radius or scale over the full spine. */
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
    if (knot.value <= 0) throw new Error(`${what} values must be positive`);
  });
  const curve: (u: number) => number = interpolateSpline({
    knots: entries.map((knot: IAutoMovieSweep.IKnot): number => knot.at),
    values: entries.map((knot: IAutoMovieSweep.IKnot): number => knot.value),
  });
  return (u: number): number => {
    const value: number = curve(u);
    if (value <= 0) throw new Error(`${what} is not positive at u ${u}`);
    return value;
  };
}
