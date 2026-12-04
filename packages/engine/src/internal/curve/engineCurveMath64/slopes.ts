import { AutoMovieEnginePchip64 } from "../../../geometry/AutoMovieEnginePchip64";

export function slopes(
  xs: readonly number[],
  values: readonly number[],
): number[] {
  return AutoMovieEnginePchip64.slopes(xs, values);
}
