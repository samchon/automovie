import { prepareCarriedClockShare } from "../../../motion/internal/prepareCarriedClockShare";

/**
 * Prepare the quintic displacement per unit initial acceleration.
 *
 * Read at seconds since the cut to get a displacement factor in seconds
 * squared. The right-hand limits at the cut are zero slope and unit acceleration.
 * At a finite end, both derivatives are zero. The factor is zero before
 * and at the cut and from the finite end onward.
 *
 * @param duration Carry time in seconds. Infinity keeps the unit acceleration
 *   after the cut.
 * @throws {Error} When reading a carry prepared with a nonpositive duration.
 */
export function prepareCarriedAcceleration(
  duration: number,
): (t: number) => number {
  const remaining: (t: number) => number = prepareCarriedClockShare(
    duration,
    "acceleration",
  );
  return (t: number): number => {
    const elapsed: number = Math.max(0, t);
    const rest: number = remaining(elapsed);
    if (rest === 0) return 0;
    // Split elapsed^2 rest^3 / 2 so only the final product can overflow.
    const scaled: number = elapsed * rest;
    return (scaled * rest) * (scaled / 2);
  };
}
