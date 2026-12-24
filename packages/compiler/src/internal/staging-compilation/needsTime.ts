import type { IAutoMovieResolvedViolation } from "@automovie/interface";

/**
 * Whether more time would mend a violation and another pose would not.
 *
 * It is so where a rig limits a speed or an acceleration, because both fall when the same
 * movement lasts longer.
 */
export function needsTime({ of }: Pick<IAutoMovieResolvedViolation, "of">): boolean {
  return of.type === "limit" && (of.field === "speed" || of.field === "acceleration");
}
