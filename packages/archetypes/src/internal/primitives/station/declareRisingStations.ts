import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Name each station height at its authored index for a leaf's rising order. */
export function declareRisingStations(
  stations: readonly { readonly y: M }[],
): readonly IAutoMoviePartLeaf.IRisingPlace[] {
  return stations.map(({ y }, i) => ({ path: ["stations", i, "y"], value: y }));
}
