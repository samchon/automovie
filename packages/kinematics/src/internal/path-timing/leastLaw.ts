import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { ITimingLaw } from "./ITimingLaw";
import type { ITimingReach } from "./ITimingReach";
import { SPEED_ROUNDING } from "./SPEED_ROUNDING";
import { scaleSeconds } from "./scaleSeconds";

/**
 * The least duration at which a law keeps all limits, or `null` when none does.
 *
 * The share of the worst limit at one duration tells by which factor the time has to
 * change if the course only scaled. That is the next guess, as long as it lies in the
 * known bracket.
 *
 * A longer time slows only the way between the ends. Once it no longer changes the worst
 * limit, the speeds at the ends alone exceed it, and no duration helps.
 *
 * @param reach The worst limit at a duration.
 * @param guess The first duration that is tried.
 * @param tolerance Greatest error of the duration, seconds. The search ends within it, or
 *   within the closeness of a duration where that is more.
 */
export function leastLaw(
  { least, most, steady }: ITimingLaw,
  reach: (duration: number) => ITimingReach | null,
  guess: number,
  tolerance: number,
): number | null {
  const bounded = (duration: number): number => Math.min(
    most ?? Infinity,
    Math.max(least, duration),
  );
  const factorAt = (duration: number): number => {
    const worst: ITimingReach | null = reach(duration);
    return worst === null ? 0 : scaleSeconds(worst);
  };
  let low: number = least;
  let high: number = bounded(guess);
  let factor: number = factorAt(high);
  // A longer time may need a sharper deceleration into the middle.
  // Bracket from a feasible steady course before doubling past it.
  if (
    steady !== undefined &&
    steady !== high &&
    (steady < high ||
    factor > 1 + DURATION_CLOSENESS)
  ) {
    const atSpeed = factorAt(steady);
    if (atSpeed <= 1 + DURATION_CLOSENESS) {
      high = steady;
      factor = atSpeed;
    }
  }
  for (let doublings: number = 0; factor > 1 + DURATION_CLOSENESS; ++doublings) {
    if (high === most || doublings === DOUBLINGS) return null;
    low = high;
    high = bounded(high * Math.max(2, factor));
    const longer: number = factorAt(high);
    if (
      longer > 1 + DURATION_CLOSENESS &&
      Math.abs(longer - factor) <= SPEED_ROUNDING * factor
    )
      return null;
    factor = longer;
  }
  if (
    high > least &&
    least > 0 &&
    low === least &&
    factorAt(least) <= 1 + DURATION_CLOSENESS
  )
    return least;
  let next: number = high * factor;
  for (
    let step: number = 1;
    high - low > Math.max(tolerance, DURATION_CLOSENESS * high) &&
      factor < 1 - DURATION_CLOSENESS;
    ++step
  ) {
    // Every third step halves the bracket, whatever the guesses do.
    const inside: boolean = step % 3 !== 0 && next > low && next < high;
    const tried: number = inside ? next : (low + high) / 2;
    const found: number = factorAt(tried);
    if (found > 1 + DURATION_CLOSENESS) low = tried;
    else {
      high = tried;
      factor = found;
    }
    next = tried * found * (1 + DURATION_CLOSENESS / 2);
  }
  return high;
}

/** Greatest number of times a duration is doubled. The speed between the ends is then a billionth of the first. */
const DOUBLINGS = 30;
