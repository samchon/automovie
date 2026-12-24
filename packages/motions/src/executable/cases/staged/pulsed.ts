import type { playRows } from "./playRows";

/**
 * Rows for `playRows` that go from one posture to another and back as often as stated, and end where they began.
 *
 * Row `2n + 1` is the peak number `n`, counted from 0.
 *
 * @param peaks The postures between, one after another, and from the first one again.
 * @param times.seconds Seconds of one way there and back.
 * @param times.rise Seconds of the way there alone, half of both when absent.
 */
export function pulsed(
  rest: playRows.IShown, peaks: readonly [playRows.IShown, ...playRows.IShown[]],
  { count, seconds, rise = seconds / 2 }: { readonly count: number; readonly seconds: number; readonly rise?: number },
): readonly [playRows.IRow, ...playRows.IRow[]] {
  return [[0, rest], ...Array.from({ length: count }, (_, index): readonly playRows.IRow[] => [[rise, peaks[index % peaks.length]!], [seconds - rise, rest]]).flat()];
}
