import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelLaw } from "@automovie/interface";

import { EQUINE_PACK_CARGO } from "./EQUINE_PACK_CARGO";
import { EQUINE_PACK_MULE } from "./EQUINE_PACK_MULE";
import type { IEquinePackSaddleResult } from "./IEquinePackSaddleResult";

/** The manual's value at the manual's mule, grown with the height to a power. */
function grown(value: number, power: number): IAutoMovieModelLaw<"withers"> {
  return {
    terms: [
      { factor: value, powers: { withers: { power, per: EQUINE_PACK_MULE } } },
    ],
  };
}

/**
 * The cargo saddle's size for an equid: its pads along and across the back,
 * and its rigged weight, scaled from the manual's mule by height and by height
 * cubed.
 * @param withers The equid's height at the withers, metres.
 * @returns The pads' length along and width across the back, metres, and the
 * rigged saddle's mass, kilograms.
 */
export function saddleEquinePack(
  withers: number,
): Readonly<IEquinePackSaddleResult> {
  const values: Readonly<Record<"withers", number>> = { withers };
  return {
    along: AutoMovieCoreModelCompiler.derive(
      grown(EQUINE_PACK_CARGO.along, 1),
      values,
    ),
    across: AutoMovieCoreModelCompiler.derive(
      grown(EQUINE_PACK_CARGO.across, 1),
      values,
    ),
    rigged: AutoMovieCoreModelCompiler.derive(
      grown(EQUINE_PACK_CARGO.rigged, 3),
      values,
    ),
  };
}
