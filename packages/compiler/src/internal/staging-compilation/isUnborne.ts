import type { IAutoMovieResolvedViolation } from "@automovie/interface";

/** Whether a violation says that the contacts of some bodies do not bear them. */
export function isUnborne(
  { of }: Pick<IAutoMovieResolvedViolation, "of">,
): boolean {
  return of.type === "limit" && of.field === "support";
}
