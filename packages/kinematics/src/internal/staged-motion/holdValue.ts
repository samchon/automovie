import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * A curve of one piece that keeps its value.
 *
 * In an interval without length the piece lasts one second, because the times of a curve
 * rise. No reader sees that second.
 */
export function holdValue(
  kind: IAutoMovieStagedCurve["kind"],
  value: readonly number[],
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve {
  return {
    kind,
    width: kind === "scalar" ? 1 : kind === "place" ? 3 : 4,
    times: Float64Array.of(start, start < end ? end : start + 1),
    coefficients: Float64Array.from(value.flatMap((one) => [one, 0, 0, 0])),
  };
}
