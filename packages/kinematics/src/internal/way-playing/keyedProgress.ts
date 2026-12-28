import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * Keep the clock of each keyed place or attitude on a single linear time law.
 *
 * A normalized parameter need not divide back to its original second. Start the
 * same line again at each declared second so both the way and its targets see
 * that event just once. Keep absolute seconds for the knots. Subtracting the
 * start, then adding it back can otherwise move one of them to a neighbour.
 * A shortened interval still uses the full span as scale. For a way fitted
 * directly in seconds (`span` null), the progress is the identity.
 */
export function keyedProgress(
  { start, end }: IAutoMovieMotionInterval,
  span: number | null,
  points: Float64Array,
  keys: Float64Array | null,
  corners: Float64Array,
): { readonly progress: IAutoMovieStagedCurve; readonly passes: Float64Array } {
  const inside: Set<number> = new Set();
  for (const list of [points, keys])
    if (list !== null)
      for (const second of list)
        if (second > start && second < end) inside.add(second);
  const times: Float64Array = new Float64Array(inside.size + 2);
  times.set(
    [...inside].sort((a, b) => a - b),
    1,
  );
  times[0] = start;
  times[times.length - 1] = end;
  const coefficients: Float64Array = new Float64Array(4 * (times.length - 1));
  const sharp: Set<number> = new Set(corners);
  const passes: number[] = [];
  for (let index: number = 0; index < times.length - 1; ++index) {
    const second: number = times[index]!;
    const share: number = span === null ? second : (second - start) / span;
    coefficients[4 * index] = share;
    coefficients[4 * index + 1] = span === null ? 1 : 1 / span;
    if (index > 0 && sharp.has(share)) passes.push(second);
  }
  return {
    progress: { kind: "scalar", width: 1, times, coefficients },
    passes: Float64Array.from(passes),
  };
}
