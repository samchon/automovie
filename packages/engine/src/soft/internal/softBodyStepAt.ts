import { IAutoMovieSoftBodyDomain } from "@automovie/interface";

/*
 * Convert shot seconds to a nonnegative absolute step. A fixed 1e-9 step-space
 * allowance handles near-boundary floating rounding; the caller admits positive
 * clock spacing and checks the step budget, which also refuses an unbounded
 * time.
 */
export function softBodyStepAt(
  domain: IAutoMovieSoftBodyDomain,
  time: number,
): number {
  // Pre-roll seconds contribute no elapsed time to the fixed clock.
  const elapsed: number = time - Math.min(time, 0);
  return Math.floor(elapsed / domain.solver.fixedStepSeconds + 1e-9);
}
