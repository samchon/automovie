import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** State one Bezier curve between two flat-chart points. */
export function declareCurve(from: IAutoMovieGarmentDeclaration.Point, bend: IAutoMovieGarmentDeclaration.Bend, to: IAutoMovieGarmentDeclaration.Point): IAutoMovieGarmentDeclaration.ICurve {
  return { from, bend, to };
}
