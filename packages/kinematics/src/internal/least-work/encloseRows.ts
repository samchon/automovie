import type { IEnclosed } from "./IEnclosed";
import type { IRowBound } from "./IRowBound";
import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";

/**
 * Bound the numbers of a statement between two seconds at which they were read.
 *
 * Each number is compared as its difference from its least and from its greatest value,
 * because either may move. A difference that changes at most by `L` a second lies within half
 * of its two values and the way that `L` allows. One whose second rate is at most `M` lies
 * beyond both values by at most the square of the length times `M` over 8. One with a
 * bounded fourth rate lies within the four control values of the cubic through both values
 * and rates, and the error of that cubic, the fourth power of the length times the bound
 * over 384. All hold, so the narrowest one counts, and it never leaves out a value that was
 * read.
 */
export function encloseRows(
  first: ISampled,
  last: ISampled,
  bounds: readonly IRowBound[],
): IEnclosed {
  const seconds: number = last.second - first.second;
  let holds: boolean = true;
  let slack: number = 0;
  const look = (
    bound: IRowBound,
    tolerance: number,
    [value, other]: readonly [IRead, IRead],
    [asked, next]: readonly [IRead, IRead],
    sign: 1 | -1,
  ): void => {
    // Turned about for a least value, a miss is always above 0.
    const [d0, d1]: readonly [number, number] = [
      sign * (value.value - asked.value),
      sign * (other.value - next.value),
    ];
    const own = bound.asked ?? askedRates([asked, next], seconds);
    let high: number = Math.min(
      (d0 + d1) / 2 + (seconds * (bound.first + own.first)) / 2,
      Math.max(d0, d1) + (seconds * seconds * (bound.second + own.second)) / 8,
    );
    if (value.rate !== null && other.rate !== null && bound.fourth < Infinity) {
      const third: number = seconds / 3;
      const rise = (one: IRead, wanted: IRead): number => sign *
        (one.rate! -
        wanted.rate!);
      const beside: number = (seconds *
        seconds *
        seconds *
        seconds *
        bound.fourth) /
        384;
      high =
        Math.min(high, Math.max(d0, d0 + third * rise(value, asked), d1 - third * rise(other, next), d1) + beside);
    }
    high = Math.max(high, d0, d1);
    if (high > tolerance) holds = false;
    slack = Math.max(slack, (high - Math.max(d0, d1)) / tolerance);
  };
  for (const [index, bound] of bounds.entries()) {
    const [from, to]: readonly [ISampledRow, ISampledRow] = [
      first.rows[index]!,
      last.rows[index]!,
    ];
    const read: readonly [IRead, IRead] = [
      { value: from.value, rate: from.change },
      { value: to.value, rate: to.change },
    ];
    if (from.least > -Infinity)
      look(bound, from.tolerance, read, [{ value: from.least, rate: from.leastRate }, { value: to.least, rate: to.leastRate }], -1);
    if (from.most < Infinity)
      look(bound, from.tolerance, read, [{ value: from.most, rate: from.mostRate }, { value: to.most, rate: to.mostRate }], 1);
  }
  return { holds, slack };
}

/** A number at one second with its change per second, or `null` when that is unknown. */
interface IRead {
  readonly value: number;
  readonly rate: number | null;
}

/** Greatest size of the first and of the second rate of the cubic through two values and their rates. */
function askedRates(
  [from, to]: readonly [IRead, IRead],
  seconds: number,
): { readonly first: number; readonly second: number } {
  const slope: number = (to.value - from.value) / seconds;
  const [a, b]: readonly [number, number] = [from.rate!, to.rate!];
  return {
    first: Math.max(Math.abs(a), Math.abs(b), Math.abs(3 * slope - a - b)),
    second: Math.max(Math.abs(6 * slope - 4 * a - 2 * b), Math.abs(-6 * slope + 2 * a + 4 * b)) / seconds,
  };
}
