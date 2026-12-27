import type { IClockViolation } from "./IClockViolation";
import { isRateLimit } from "./isRateLimit";

/**
 * Whether more time would mend a violation and another pose would not.
 *
 * It is so where every way through the same poses passes a limit of speed or acceleration.
 * Where only the cubic between them does, a further pose brings it nearer to the least that the way
 * asks for, and more time would slow a movement that needs none.
 */
export function needsTime(
  { of, certain, duration }: Pick<IClockViolation, "of" | "certain" | "duration">,
): boolean {
  return isRateLimit({ of }) && (duration !== undefined || (certain ?? 0) > 0);
}
