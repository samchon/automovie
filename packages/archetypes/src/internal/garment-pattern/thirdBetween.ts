import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** A third of the distance between two points, the length of a curve's handle beside a dart. */
export function thirdBetween(
  from: IAutoMovieGarmentDeclaration.Point,
  to: IAutoMovieGarmentDeclaration.Point,
): IAutoMovieGarmentDeclaration.Coordinate {
  return { at: 0, of: [{ measure: "distance", from, to, times: 1 / 3 }] };
}
