import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** A share of a declared figure, as a chart coordinate. */
export function share(
  figure: string,
  times: number,
): IAutoMovieGarmentDeclaration.Coordinate {
  return { at: 0, plus: { [figure]: times } };
}
