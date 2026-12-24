import type { IAutoMovieResolvedViolation } from "@automovie/interface";

/** Whether a rig limits a speed or an acceleration there, both of which fall when the same movement lasts longer. */
export function isRateLimit(
  { of }: Pick<IAutoMovieResolvedViolation, "of">,
): boolean {
  return of.type === "limit" &&
    (of.field === "speed" ||
    of.field === "acceleration");
}
