import { AutoMovieCorePchip64 } from "../../../geometry/curve/AutoMovieCorePchip64";

/** Delegate to `AutoMovieCorePchip64.slopes`. */
export function slopes(
  xs: readonly number[],
  values: readonly number[],
): number[] {
  return AutoMovieCorePchip64.slopes(xs, values);
}
