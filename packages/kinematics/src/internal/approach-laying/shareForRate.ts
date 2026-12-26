import { FINEST } from "./FINEST";
import type { IUnitStep } from "./IUnitStep";
import { solveBracket } from "./solveBracket";
import { stepProduct } from "./stepProduct";

/**
 * The share of its step at which a movement has the asked rate at its target.
 *
 * The rate of the step over what is done falls from the begin on, so there is one share
 * for each. A rate that is too high for any share from `low` on takes `low`, and what is
 * left of it goes to the second term.
 *
 * @param rate The rate over the mean one of the movement.
 */
export function shareForRate(step: IUnitStep, rate: number): number {
  // A complete step ends at rest. Its last cubic can round the derivative to either side of zero,
  // which is not an interior root to search for. A rate against the way goes on from there without
  // a jump, so one that a solve leaves a little below zero is met as rest is.
  if (rate <= 0) return 1 - (1 - AGAINST) * Math.min(1, -rate);
  if (rate >= stepProduct(step, step.low)) return step.low;
  return solveBracket(
    (share) => stepProduct(step, share) - rate,
    step.low,
    1,
    FINEST,
  );
}

/**
 * Share at which a movement meets a target whose rate goes against its way as fast as its mean one, or faster.
 *
 * A choice. Of 0.5, 0.68, 0.85 and 1 it lets the coordinate pass its target least: by
 * 0.076 of the way for a rate of -1 times the mean one. It is a share, so it holds for
 * every size.
 */
const AGAINST = 0.85;
