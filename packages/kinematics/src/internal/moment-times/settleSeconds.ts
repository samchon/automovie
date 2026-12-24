import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ISecondsTry } from "./ISecondsTry";
import type { SettledSeconds } from "./SettledSeconds";
import { secantStep } from "./secantStep";

/**
 * Tries without a gain by a whole step after which the search ends. When all of them fail, the
 * last step is 1/64 of a whole one.
 */
const TRIES = 8;

/** Part of its step by which the miss has to shrink for a try to count as better. */
const GAIN = 1 / 4;

/**
 * Part of the rest that the very first miss must keep. Nothing has shown a slope yet, so the
 * error may be greater than the miss. It stays within the rest as long as no more than 31 of
 * 32 parts of an error come back.
 */
const UNTAUGHT = 1 / 32;

/**
 * Find seconds from which the same seconds follow.
 *
 * Putting the seconds that follow in again finds them only where an error shrinks by that.
 * Here each try shows how the misses change, and the next one stands where they would vanish.
 * A step that does not lower the miss is taken back, and it still teaches. From the second
 * failure on the step is halved. So the search also finds seconds from which an error would
 * grow.
 *
 * A gain by a part of a step lets the next one be whole again, but does not make the search
 * longer. Where the seconds that follow jump over the answer, such gains go on without end while
 * the miss never vanishes. A gain by a whole step takes at least a quarter
 * off the miss, so there are only so many of them, and the search ends.
 *
 * It ends by what is left and not by how far the last step went: the seconds that follow are
 * accepted when the slope puts the answer within the rest of them.
 *
 * @param start Where the search begins. Not a number for a moment that does not come.
 * @param read Numbers of the moments on which the following seconds depend.
 * @param rest Seconds by which the answer may miss.
 * @param next What follows from some seconds.
 */
export function settleSeconds<T>(
  start: Float64Array,
  read: readonly number[],
  rest: number,
  next: (
    seconds: Float64Array,
  ) => { readonly seconds: Float64Array; readonly answer: T },
): SettledSeconds<T> {
  const taught: ISecondsTry<T>[] = [];
  let base: ISecondsTry<T> | null = null;
  let seconds: Float64Array = start;
  let failures: number = 0;
  let tries: number = 0;
  let share: number = 1;
  for (;;) {
    const at: Float64Array = seconds;
    const { seconds: after, answer } = next(at);
    const miss: Float64Array = after.map(
      (second: number, moment: number): number => second - at[moment],
    );
    const size: number = Math.sqrt(
      read.reduce(
        (sum: number, moment: number): number => sum + miss[moment] * miss[moment],
        0,
      ),
    );
    const tried: ISecondsTry<T> = { seconds: at, miss, size, answer };
    ++tries;
    if (base === null || size < base.size * (1 - GAIN * share)) {
      if (share === 1) tries = 0;
      if (base !== null) taught.unshift(base);
      base = tried;
      failures = 0;
    } else {
      taught.unshift(tried);
      ++failures;
    }

    const best: ISecondsTry<T> = base;
    const step: Float64Array = secantStep(best, taught, read);
    const isSettled: boolean = taught.length === 0
      ? read.every((moment: number): boolean => Math.abs(best.miss[moment]) <= rest * UNTAUGHT)
      : read.every((moment: number): boolean =>
        Math.abs(step[moment]) <= rest && Math.abs(step[moment] - best.miss[moment]) <= rest);
    if (isSettled) return { type: "settled", answer: best.answer };
    if (tries === TRIES) {
      const moment: number = read.reduce((worst: number, one: number): number =>
        Math.abs(best.miss[one]) > Math.abs(best.miss[worst]) ? one : worst,
      );
      return {
        type: "open",
        answer: best.answer,
        moment,
        second: best.seconds[moment],
        miss: best.miss[moment],
      };
    }
    const part: number = failures < 2
      ? 1
      : AutoMovieGeometryMath.pow(2, 1 - failures);
    share = part;
    seconds =
      best.seconds.map((second: number, moment: number): number => Math.max(0, second + part * step[moment]));
  }
}
