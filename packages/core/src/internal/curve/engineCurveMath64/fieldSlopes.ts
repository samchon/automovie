import { AutoMovieCorePchip64 } from "../../../geometry/curve/AutoMovieCorePchip64";

/** Delegate to `AutoMovieCorePchip64.fieldSlopes`. */
export function fieldSlopes(
  xs: readonly number[],
  rows: readonly (readonly (readonly number[])[])[],
): [number, number, number][][] {
  return AutoMovieCorePchip64.fieldSlopes(xs, rows);
}
