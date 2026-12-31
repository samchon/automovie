import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** A figure plus a multiple of how far one point lies from another. */
export function share(
  measure: IAutoMovieGarmentDeclaration.IMeasure["measure"],
  from: IAutoMovieGarmentDeclaration.Point,
  to: IAutoMovieGarmentDeclaration.Point,
  times: IAutoMovieGarmentDeclaration.Amount,
  at: number = 0,
): Exclude<IAutoMovieGarmentDeclaration.Coordinate, number> {
  return { at, of: [{ measure, from, to, times }] };
}
