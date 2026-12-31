import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Name each station height at its authored index for a turned leaf's rising order. */
export function declareRisingStations(
  stations: readonly { readonly y: Measure }[],
): readonly IAutoMoviePartLeaf.IRisingPlace[] {
  return stations.map(({ y }, i) => ({ path: ["stations", i, "y"], value: y }));
}
