import { prepareCarriedClockShare } from "../../../motion/internal/prepareCarriedClockShare";

/**
 * Prepare the quintic displacement per unit initial velocity.
 *
 * Read at seconds since the cut to get a displacement factor in seconds.
 * The right-hand limits at the cut are unit slope and zero acceleration.
 * At a finite end, both derivatives are zero. The factor is zero before
 * and at the cut and from the finite end onward.
 *
 * @param duration Carry time in seconds. Infinity keeps the unit slope
 *   after the cut.
 * @throws {Error} When reading a carry prepared with a nonpositive duration.
 */
export function prepareCarriedRate(duration: number): (t: number) => number {
  const remaining: (t: number) => number = prepareCarriedClockShare(
    duration,
    "rate",
  );
  return (t: number): number => {
    const elapsed: number = Math.max(0, t);
    const rest: number = remaining(elapsed);
    if (rest === 0) return 0;
    // D u (1 - u)^3 (1 + 3 u), with elapsed = D u and rest = 1 - u.
    return elapsed * (rest * rest * rest * (4 - 3 * rest));
  };
}
