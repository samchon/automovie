import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * List the seconds in which two curves differ in any bit.
 *
 * The pieces of both are walked in order of time. Only two pieces with the same ends and the
 * same coefficients are the same movement, so a curve that is cut otherwise counts as changed
 * there. Curves that begin or end apart, or that repeat, differ over all of the time.
 *
 * @param interval Seconds over which the curves are read.
 */
export function curveChanges(
  before: IAutoMovieStagedCurve | null,
  now: IAutoMovieStagedCurve | null,
  interval: IAutoMovieMotionInterval,
): readonly IAutoMovieMotionInterval[] {
  if (before === now) return [];
  if (
    before === null ||
    now === null ||
    before.kind !== now.kind ||
    before.repeats !== undefined ||
    now.repeats !== undefined
  )
    return [interval];
  const [old, next]: readonly [Float64Array, Float64Array] = [
    before.times,
    now.times,
  ];
  if (old[0] !== next[0] || old.at(-1) !== next.at(-1)) return [interval];
  const size: number = 4 * now.width;
  const same = (i: number, j: number): boolean => {
    if (old[i] !== next[j] || old[i + 1] !== next[j + 1]) return false;
    for (let number: number = 0; number < size; ++number)
      if (
        !Object.is(before.coefficients[size * i + number], now.coefficients[size * j + number])
      )
        return false;
    return true;
  };
  const changed: IAutoMovieMotionInterval[] = [];
  let [i, j]: [number, number] = [0, 0];
  while (i < old.length - 1 && j < next.length - 1) {
    const [first, second]: readonly [number, number] = [
      old[i + 1]!,
      next[j + 1]!,
    ];
    if (!same(i, j)) {
      const start: number = Math.min(old[i]!, next[j]!);
      const end: number = Math.max(first, second);
      const last: IAutoMovieMotionInterval | undefined = changed.at(-1);
      if (last !== undefined && last.end >= start)
        changed[changed.length -
        1] = { start: last.start, end: Math.max(last.end, end) };
      else changed.push({ start, end });
    }
    if (first <= second) ++i;
    if (second <= first) ++j;
  }
  return changed;
}
