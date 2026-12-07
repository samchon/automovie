import type { IAutoMovieHumanNeckSource } from "@automovie/interface";

/**
 * Exact full-period mean of the authored harmonics, calibration mm.
 */
export function humanNeckSourceMean(
  row: IAutoMovieHumanNeckSource.IRow,
): [number, number, number] {
  return [
    row.origin[0] + row.depth * row.ring.x[0]!,
    row.origin[1] + row.scale * row.ring.y[0]!,
    row.origin[2],
  ];
}
