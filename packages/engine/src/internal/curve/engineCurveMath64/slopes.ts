import { AutoMovieEnginePchip64 } from "../../../geometry/AutoMovieEnginePchip64";

/** Delegate to `AutoMovieEnginePchip64.slopes`. */
export function slopes(
  xs: readonly number[],
  values: readonly number[],
): number[] {
  return AutoMovieEnginePchip64.slopes(xs, values);
}
