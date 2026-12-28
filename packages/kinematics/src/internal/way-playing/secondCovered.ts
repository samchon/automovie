import type { ICoveredWay } from "./ICoveredWay";

/**
 * Tell the second at which something has covered a way since another second, or answer `null` when it
 * never does.
 *
 * Uses binary search over the rising step starts and cumulative distances without copying the array.
 *
 * @param from The second from which the way counts.
 * @param metres The way.
 * @param near Metres that may lack at the end.
 */
export function secondCovered(
  covered: ICoveredWay,
  from: number,
  metres: number,
  near: number,
): number | null {
  const count: number = covered.length;
  if (count === 0) return null;
  const last: ICoveredWay.IStep = covered[count - 1]!;
  const whole: number = last.metres + wayIn(last, last.end);
  const { index: fromIndex, metres: atFrom } = metresAt(covered, count, from);
  const goal: number = atFrom + metres;
  if (goal > whole + near) return null;

  const target: number = goal <= whole ? goal : whole;
  // Find the first step whose cumulative end distance is at least `target`.
  let low: number = fromIndex < 0 ? 0 : fromIndex;
  let high: number = count - 1;
  while (low < high) {
    const mid: number = (low + high) >>> 1;
    const one: ICoveredWay.IStep = covered[mid]!;
    if (one.metres + wayIn(one, one.end) < target) low = mid + 1;
    else high = mid;
  }
  const step: ICoveredWay.IStep = covered[low]!;
  const { start, end, speeds: [first, then] } = step;
  // The root of an even change of speed, in the form that divides by no small difference.
  const left: number = Math.max(0, target - step.metres);
  const gain: number = (then - first) / (end - start);
  const reached: number = first +
    Math.sqrt(Math.max(0, first * first + 2 * gain * left));
  return reached > 0 ? Math.min(end, start + (2 * left) / reached) : start;
}

/** Metres that are covered at a second, and the index of the step covering it (`-1` if before all steps). */
function metresAt(
  covered: ICoveredWay,
  count: number,
  second: number,
): { readonly index: number; readonly metres: number } {
  if (covered[0]!.start > second) return { index: -1, metres: 0 };
  let low: number = 0;
  let high: number = count - 1;
  while (low < high) {
    const mid: number = (low + high + 1) >>> 1;
    if (covered[mid]!.start <= second) low = mid;
    else high = mid - 1;
  }
  const step: ICoveredWay.IStep = covered[low]!;
  return { index: low, metres: step.metres + wayIn(step, second) };
}

/** Metres from the begin of a step up to a second. */
function wayIn(
  { start, end, speeds: [first, last] }: ICoveredWay.IStep,
  second: number,
): number {
  const gone: number = Math.min(second, end) - start;
  return gone * (first + ((last - first) * gone) / (2 * (end - start)));
}
