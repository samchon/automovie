/**
 * Return a water wave phase unchanged, or throw when it overflowed.
 *
 * @throws RangeError If the phase is infinite.
 */
export function checkedWaterPhase(angle: number): number {
  // A far point or late time overflows the accumulated phase.
  if (Math.abs(angle) === Infinity)
    throw new RangeError("The water wave phase is unrepresentable.");
  return angle;
}
