import { AutoMovieGeometryPchip64 } from "../../../geometry/curve/AutoMovieGeometryPchip64";

/** Delegate to `AutoMovieGeometryPchip64.slopes`. */
export function slopes(
  xs: readonly number[],
  values: readonly number[],
): number[] {
  return AutoMovieGeometryPchip64.slopes(xs, values);
}
