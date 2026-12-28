import type { IUnitStep } from "./IUnitStep";
import { cubicBranchRoot } from "./cubicBranchRoot";
import { stepProduct } from "./stepProduct";

/**
 * The share of its step at which a movement has the asked rate at its target, in closed form.
 *
 * The rate of the step over what is done falls from the begin on, so there is one share
 * for each. A rate that is too high for any share from the least one on takes that, and what is
 * left of it goes to the second term.
 *
 * On an eased step, `x s'(x) / s(x) = q` reduces to `v² (3 - c v) = r` on `[0, 2 / c]` for
 * both the middle piece (`v = (x - a) / x`, `c = q`) and the last piece (`v = 1 - x`,
 * `c = 3 - q`). On a level step, the cruise is linear in `x` and the last ramp is quadratic in
 * `v = 1 - x`.
 *
 * @param rate The rate over the mean one of the movement.
 * @param least The least share that it may take.
 */
export function shareForRate(
  step: IUnitStep,
  rate: number,
  least: number = step.low,
): number {
  // A complete step ends at rest. Its last cubic can round the derivative to either side of zero,
  // which is not an interior root to search for. A rate against the way goes on from there without
  // a jump, so one that a solve leaves a little below zero is met as rest is.
  if (rate <= 0) return 1 - (1 - AGAINST) * Math.min(1, -rate);
  if (rate >= stepProduct(step, least)) return least;
  const { times, coefficients }: IUnitStep = step;
  const first: number = times[1]!;
  const second: number = times[2]!;
  const bendProduct: number = (second * coefficients[9]!) / coefficients[8]!;
  if (rate === bendProduct) return Math.max(least, second);
  const third0: number = coefficients[3]!;
  if (third0 !== 0) {
    if (rate > bendProduct) {
      const v: number = cubicBranchRoot(
        rate,
        ((3 - rate) * (second - first) * (1 - first)) / second,
      );
      return Math.min(second, Math.max(least, first / (1 - v)));
    }
    const v: number = cubicBranchRoot(
      3 - rate,
      rate * (1 - first) * (1 - second),
    );
    return Math.min(1, Math.max(least, 1 - v));
  }
  if (rate > bendProduct) {
    const accel1: number = coefficients[6]!;
    if (accel1 !== 0) return least;
    const c0: number = coefficients[4]!;
    const c1: number = coefficients[5]!;
    const u: number = (c1 * first - rate * c0) / (c1 * (rate - 1));
    return Math.min(second, Math.max(least, first + u));
  }
  const k: number = -coefficients[10]!;
  const v: number =
    rate / (k + Math.sqrt(Math.max(0, k * (k - rate * (2 - rate)))));
  return Math.min(1, Math.max(least, 1 - v));
}

/**
 * Share at which a movement meets a target whose rate goes against its way as fast as its mean one, or faster.
 *
 * A choice. Of 0.5, 0.68, 0.85 and 1 it lets the coordinate pass its target least: by
 * 0.076 of the way for a rate of -1 times the mean one. It is a share, so it holds for
 * every size.
 */
const AGAINST = 0.85;
