import { AutoMovieEnginePchip64 } from "../../../geometry/AutoMovieEnginePchip64";

/** Delegate to `AutoMovieEnginePchip64.fieldSlopes`. */
export function fieldSlopes(
  xs: readonly number[],
  rows: readonly (readonly (readonly number[])[])[],
): [number, number, number][][] {
  return AutoMovieEnginePchip64.fieldSlopes(xs, rows);
}
