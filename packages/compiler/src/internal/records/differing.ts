import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

const ALWAYS: IAutoMovieMotionInterval = { start: -Infinity, end: Infinity };

/**
 * Give the seconds in which two lists of curves differ, rising and apart from each
 * other. Curves are paired by number. A piece that was split without a change of
 * its values counts as different.
 *
 * @reference PixarAnimationStudios/OpenUSD ab07024aeea89536be6a150ec7464fa73aaf27a2
 *   (Tomorrow Open Source Technology License 1.0), `pxr/base/ts/diff.cpp`, `Ts_Diff` and
 *   `_CompareSegments`. The method is taken: both curves are walked segment by segment,
 *   and what lies outside the knots belongs to the first and the last one.
 */
export function differing(
  before: readonly IAutoMovieStagedCurve[],
  after: readonly IAutoMovieStagedCurve[],
): readonly IAutoMovieMotionInterval[] {
  if (before.length !== after.length) return [ALWAYS];
  const found: IAutoMovieMotionInterval[] = [];
  for (const [i, curve] of before.entries()) {
    const other: IAutoMovieStagedCurve = after[i]!;
    if (curve === other) continue;
    if (curve.kind !== other.kind || curve.width !== other.width) return [ALWAYS];
    found.push(...piecesApart(curve, other), ...passesApart(curve, other));
  }
  const joined: IAutoMovieMotionInterval[] = [];
  for (const span of found.sort((a, b) => a.start - b.start || a.end - b.end)) {
    const last: IAutoMovieMotionInterval | undefined = joined.at(-1);
    if (last && span.start <= last.end) joined[joined.length - 1] = { start: last.start, end: Math.max(last.end, span.end) };
    else joined.push(span);
  }
  return joined;
}

/** The seconds of the pieces that stand in one curve and not in the other. */
function piecesApart(before: IAutoMovieStagedCurve, after: IAutoMovieStagedCurve): IAutoMovieMotionInterval[] {
  const repeats: boolean = passesOf(before) > 1 || passesOf(after) > 1;
  const found: IAutoMovieMotionInterval[] = [];
  function add({ times }: IAutoMovieStagedCurve, piece: number): void {
    found.push({
      // A curve keeps its first value before its start and its last one after its end.
      start: piece === 0 ? -Infinity : times[piece]!,
      // Every later pass adds to what this one gained.
      end: repeats || piece === times.length - 2 ? Infinity : times[piece + 1]!,
    });
  }
  let i: number = 0;
  let j: number = 0;
  while (i < before.times.length - 1 || j < after.times.length - 1) {
    const left: number = i < before.times.length - 1 ? before.times[i]! : Infinity;
    const right: number = j < after.times.length - 1 ? after.times[j]! : Infinity;
    if (left === right && equalPieces(before, i, after, j)) {
      ++i;
      ++j;
      continue;
    }
    if (left <= right) add(before, i++);
    if (right <= left) add(after, j++);
  }
  return found;
}

function equalPieces(before: IAutoMovieStagedCurve, i: number, after: IAutoMovieStagedCurve, j: number): boolean {
  if (!Object.is(before.times[i], after.times[j]) || !Object.is(before.times[i + 1], after.times[j + 1])) return false;
  const count: number = 4 * before.width;
  for (let k: number = 0; k < count; ++k)
    if (!Object.is(before.coefficients[i * count + k], after.coefficients[j * count + k])) return false;
  return true;
}

/** The seconds that differ because the pieces come again in another way. */
function passesApart(before: IAutoMovieStagedCurve, after: IAutoMovieStagedCurve): IAutoMovieMotionInterval[] {
  const found: IAutoMovieMotionInterval[] = [];
  if (passesOf(before) !== passesOf(after))
    found.push({ start: Math.min(endOf(before, passesOf(before)), endOf(after, passesOf(after))), end: Infinity });
  if (before.repeats && after.repeats
      && before.repeats.rise.some((gain, i) => !Object.is(gain, after.repeats!.rise[i])))
    found.push({ start: Math.min(endOf(before, 1), endOf(after, 1)), end: Infinity });
  return found;
}

function passesOf(curve: IAutoMovieStagedCurve): number {
  return curve.repeats?.count ?? 1;
}

function endOf({ times }: IAutoMovieStagedCurve, passes: number): number {
  const first: number = times[0]!;
  return first + passes * (times[times.length - 1]! - first);
}
