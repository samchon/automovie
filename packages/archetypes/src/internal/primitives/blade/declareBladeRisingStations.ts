import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Name each blade station height at its authored index for the leaf's rising order. */
export function declareBladeRisingStations(
  stations: readonly { readonly y: M }[],
): readonly IAutoMoviePartLeaf.IRisingPlace[] {
  return stations.map(({ y }, index) => ({ path: ["stations", index, "y"], value: y }));
}
