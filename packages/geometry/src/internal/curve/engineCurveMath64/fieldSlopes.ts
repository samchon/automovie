import { AutoMovieGeometryPchip64 } from "../../../geometry/curve/AutoMovieGeometryPchip64";

/** Delegate to `AutoMovieGeometryPchip64.fieldSlopes`. */
export function fieldSlopes(
  xs: readonly number[],
  rows: readonly (readonly (readonly number[])[])[],
): [number, number, number][][] {
  return AutoMovieGeometryPchip64.fieldSlopes(xs, rows);
}
