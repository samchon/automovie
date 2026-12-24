import { powBinary64 } from "../../binary64/binary64Operations";
import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  integerMotionKeyCoefficients,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../motionKeyFraction";
import type { ICountedInterval } from "./ICountedInterval";
import type { IUnitPolynomialRootInterval } from "./IUnitPolynomialRootInterval";
import { estimateClosedFormRoots } from "./estimateClosedFormRoots";
import { evaluate } from "./evaluate";
import { openRootCount } from "./openRootCount";
import { prepareSturm } from "./prepareSturm";
import { trim } from "./trim";

/**
 * Isolate a polynomial's distinct roots in (0, 1) until `accept` returns a
 * result.
 *
 * Closed-form candidates seed narrow intervals, which a square-free Sturm count
 * certifies or replaces with the whole interval. The widest interval then
 * splits. `accept` sees the intervals every eight splits. The search returns
 * `undefined` once no interval is wider than the spacing of binary64 values at
 * its end, because no caller can tell its ends apart.
 *
 * Candidates from FCL ae86ecde788086110f8a4cea54ae1949df8a21d3,
 * `polysolver-inl.h`. Counting from FLINT, Counting and isolating real roots
 * over Z.
 */
export function solveUnitPolynomialRoots<T>(
  coefficients: readonly IMotionKeyFraction[],
  accept: (roots: readonly IUnitPolynomialRootInterval[]) => T | undefined,
): T | undefined {
  const polynomial: bigint[] = trim(integerMotionKeyCoefficients(coefficients));
  if (polynomial.length <= 1) return accept([]);
  const { squareFree, at } = prepareSturm(polynomial);

  function count(low: IMotionKeyFraction, high: IMotionKeyFraction): number {
    return openRootCount(at(low), at(high));
  }

  const total: number = count(MOTION_KEY_ZERO, MOTION_KEY_ONE);
  if (total === 0) return accept([]);
  let intervals: ICountedInterval[] = [];
  const radius: number = powBinary64(2, -24);
  const guesses: readonly number[] = estimateClosedFormRoots(squareFree)
    .filter((x: number): boolean => x > 0 && x < 1)
    .sort((a: number, b: number): number => a - b);
  for (const guess of guesses) {
    const low: IMotionKeyFraction = toMotionKeyFraction(
      Math.max(0, guess - radius),
    );
    const high: IMotionKeyFraction = toMotionKeyFraction(
      Math.min(1, guess + radius),
    );
    const previous: ICountedInterval | undefined = intervals.at(-1);
    if (
      previous !== undefined &&
      compareMotionKeyFractions(previous.high, low) >= 0
    )
      continue;
    const inside: number = count(low, high);
    if (inside > 0) intervals.push({ low, high, count: inside });
  }
  if (
    intervals.reduce(
      (sum: number, entry: ICountedInterval): number => sum + entry.count,
      0,
    ) !== total
  )
    intervals = [{ low: MOTION_KEY_ZERO, high: MOTION_KEY_ONE, count: total }];

  for (let splits: number = 0; ; ++splits) {
    if (splits % 8 === 0) {
      const result: T | undefined = accept(intervals);
      if (result !== undefined) return result;
    }
    let selected: number = 0;
    let width: IMotionKeyFraction = MOTION_KEY_ZERO;
    for (const [index, interval] of intervals.entries()) {
      const size: IMotionKeyFraction = subtractMotionKeyFractions(
        interval.high,
        interval.low,
      );
      if (
        compareMotionKeyFractions(size, width) > 0 &&
        separable(interval.high, size)
      ) {
        selected = index;
        width = size;
      }
    }
    if (width.numerator === 0n) return accept(intervals);
    const { low, high, count: found }: ICountedInterval = intervals[selected]!;
    const middle: IMotionKeyFraction = scaleMotionKeyFraction(
      addMotionKeyFractions(low, high),
      1n,
      2n,
    );
    const left: number = count(low, middle);
    const exact: number = evaluate(squareFree, middle) === 0n ? 1 : 0;
    const right: number = found - left - exact;
    const next: ICountedInterval[] = [];
    if (left > 0) next.push({ low, high: middle, count: left });
    if (exact > 0) next.push({ low: middle, high: middle, count: 1 });
    if (right > 0) next.push({ low: middle, high, count: right });
    intervals.splice(selected, 1, ...next);
  }
}

/** Least positive binary64 value. */
const LEAST: IMotionKeyFraction = toMotionKeyFraction(Number.MIN_VALUE);

/** Whether an interval is wider than the spacing of binary64 values below `high`. */
function separable(
  high: IMotionKeyFraction,
  size: IMotionKeyFraction,
): boolean {
  return (
    compareMotionKeyFractions(high, LEAST) > 0 &&
    compareMotionKeyFractions(scaleMotionKeyFraction(size, 1n << 53n, 1n), high) > 0
  );
}
