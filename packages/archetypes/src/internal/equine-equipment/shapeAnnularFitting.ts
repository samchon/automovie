import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelShapeTube } from "@automovie/interface";

import { HALF } from "../model-laws/HALF";

/**
 * A strap closed round a bar along local Y, centred on it.
 *
 * Its 32 flat sides touch the stated radii at their middles, so the corners
 * stand out by less than one percent.
 *
 * @param inner The bar's radius, metres.
 * @param outer The strap's outer radius, metres.
 * @param width The strap's width along the bar, metres.
 * @returns The round wall.
 */
export function shapeAnnularFitting(
  inner: number,
  outer: number,
  width: number,
): IAutoMovieModelShapeTube {
  const half: number = AutoMovieCoreModelCompiler.derive(HALF, { a: width });
  return {
    type: "tube",
    stations: [
      { y: -half, inner, outer },
      { y: half, inner, outer },
    ],
    segments: 32,
    arc: { from: -5.625, to: 354.375 },
    radii: "face",
  };
}
