import type { IAutoMovieModelDeclaration, IAutoMovieModelShapeTube } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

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
export function shapeAnnularFitting<D extends string>(
  inner: IAutoMovieModelDeclaration.IExpression<D>,
  outer: IAutoMovieModelDeclaration.IExpression<D>,
  width: number,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeTube, D> {
  const half = scaled<D>(0.5, width);
  return {
    type: "tube",
    stations: [
      { y: scaled(-1, half), inner, outer },
      { y: half, inner, outer },
    ],
    segments: 32,
    arc: { from: -5.625, to: 354.375 },
    radii: "face",
  };
}
