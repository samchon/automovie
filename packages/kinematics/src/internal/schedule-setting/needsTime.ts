import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { isRateLimit } from "./isRateLimit";

/**
 * Whether more time would mend a violation and another pose would not.
 *
 * It is so where every way through the same poses passes a limit of speed or acceleration.
 * Where only the cubic between them does, a further pose brings it nearer to the least that the way
 * asks for, and more time would slow a movement that needs none.
 */
export function needsTime(
  { of, certain }: Pick<AutoMovieKinematicsBaseChecking.IViolation, "of" | "certain">,
): boolean {
  return isRateLimit({ of }) && (certain ?? 0) > 0;
}
