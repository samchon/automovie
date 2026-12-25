/**
 * Multiply a non-negative frame index by a positive integer tick step,
 * returning null if the product leaves the safe integer range.
 */
export function frameBoundaryTick(frame: number, step: number): number | null {
  if (
    !Number.isSafeInteger(frame) || frame < 0 ||
    !Number.isSafeInteger(step) || step <= 0
  ) return null;
  const ticks: number = frame * step;
  return Number.isSafeInteger(ticks) ? ticks : null;
}
