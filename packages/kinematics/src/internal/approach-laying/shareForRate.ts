import { FINEST } from "./FINEST";
import type { IUnitStep } from "./IUnitStep";
import { solveBracket } from "./solveBracket";
import { stepProduct } from "./stepProduct";

/**
 * The share of its step at which a movement has the asked rate at its target.
 *
 * The rate of the step over what is done falls from the begin on, so there is one share
 * for each. A rate that is too high for any share from the least one on takes that, and what is
 * left of it goes to the second term.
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
  return solveBracket(
    (share) => stepProduct(step, share) - rate,
    least,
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
