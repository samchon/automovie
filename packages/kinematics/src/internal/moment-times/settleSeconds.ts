import type { SettledSeconds } from "./SettledSeconds";

/**
 * Find seconds from which the same seconds follow, by two readings and one correction.
 *
 * What follows from the start is read, and what follows from that. The two misses give a
 * straight line, and the third reading stands where that line misses nothing. Its answer counts,
 * and what it still misses is told when it is more than two times may differ by.
 *
 * @param start Where the search begins. Not a number for a moment that does not come.
 * @param read Numbers of the moments on which the following seconds depend.
 * @param rest Seconds by which a reading may miss to be the answer at once.
 * @param tolerance Seconds within which two times are one.
 * @param next What follows from some seconds.
 * @reference B. M. Irons, R. C. Tuck, "A version of the Aitken accelerator for computer iteration", Int. J. Numer. Methods Eng. 1, 1969, 275-277, cited from general knowledge, not opened: one factor for all unknowns from two misses. Departure: it is used once and not repeated.
 */
export function settleSeconds<T>(
  start: Float64Array,
  read: readonly number[],
  rest: number,
  tolerance: number,
  next: (
    seconds: Float64Array,
  ) => { readonly seconds: Float64Array; readonly answer: T },
): SettledSeconds<T> {
  const first: ISecondsReading<T> = readFrom(start);
  if (first.most <= rest) return { type: "settled", answer: first.answer };
  const second: ISecondsReading<T> = readFrom(first.after);
  if (second.most <= rest) return { type: "settled", answer: second.answer };

  let along: number = 0;
  let turned: number = 0;
  for (const moment of read) {
    const turn: number = second.miss[moment] - first.miss[moment];
    along += second.miss[moment] * turn;
    turned += turn * turn;
  }
  // Two equal misses show no line, and what followed last is read.
  const share: number = turned > 0 ? along / turned : 0;
  const { at, miss, worst, most, answer }: ISecondsReading<T> = readFrom(
    second.after.map((after: number, moment: number): number =>
      Math.max(0, after - share * (after - first.after[moment])),
    ),
  );
  return most <= tolerance
    ? { type: "settled", answer }
    : {
        type: "open",
        answer,
        moment: worst,
        second: at[worst],
        miss: miss[worst],
      };

  function readFrom(at: Float64Array): ISecondsReading<T> {
    const { seconds: after, answer } = next(at);
    const miss: Float64Array = after.map(
      (second: number, moment: number): number => second - at[moment],
    );
    let worst: number = -1;
    let most: number = 0;
    for (const moment of read)
      if (Math.abs(miss[moment]) > most)
        [worst, most] = [moment, Math.abs(miss[moment])];
    return { at, after, miss, worst, most, answer };
  }
}

/** What followed from some seconds. */
interface ISecondsReading<T> {
  readonly at: Float64Array;
  readonly after: Float64Array;
  readonly miss: Float64Array;

  /** The moment that misses most, -1 when none does. */
  readonly worst: number;

  /** By how much that one misses, without its sign. */
  readonly most: number;
  readonly answer: T;
}
