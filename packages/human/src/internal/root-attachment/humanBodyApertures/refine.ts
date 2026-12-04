import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { IAutoMovieHumanBodyApertures, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanLoftAperture } from "../../../lofting/AutoMovieHumanLoftAperture";

import { split } from "./split";

export function refine(
  apertures: readonly IAutoMovieHumanBodyApertures.IPrepared[],
  target: IAutoMovieLoftChain,
  heights: readonly number[],
  phases: readonly number[],
): number[] {
  if (!apertures.length) return [...heights];
  function near(s: number): boolean {
    return AutoMovieEngineLoftChain.ring(target, s, phases).some(
      (p: [number, number, number]): boolean =>
        apertures.some(
          (a: IAutoMovieHumanBodyApertures.IPrepared): boolean =>
            AutoMovieHumanLoftAperture.signed(a.outline, p, REACH) < REACH,
        ),
    );
  }

  // Rows near an opening at the spacing: the opening is a trim loop in its
  // base's chart, so no row has to resolve a slit's thickness as the cut by
  // position once needed; rows at half a thin slit's thickness multiplied
  // the rows near it without bound.
  return split(heights, near);
}

/*
 * Distance around an opening's outline that still counts as near, mm.
 */
const REACH: number = 2;
