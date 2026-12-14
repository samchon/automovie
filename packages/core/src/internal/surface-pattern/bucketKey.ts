import type { IAutoMoviePatternPlacement } from "@automovie/interface";

/*
 * The grid cell key of a placement's centre, offset by whole cells.
 */
export function bucketKey(
  placement: IAutoMoviePatternPlacement,
  cellSize: number,
  du: number,
  dv: number,
): string {
  return `${Math.floor(placement.center.u / cellSize) + du},${Math.floor(placement.center.v / cellSize) + dv}`;
}
