import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedViolation,
} from "@automovie/interface";

/** Whether a violation says that two bodies come nearer to each other than they shall. */
export function isTooNear(
  { statements }: Pick<IAutoMovieResolvedStaging, "statements">,
  { of, statement }: Pick<IAutoMovieResolvedViolation, "of" | "statement">,
): boolean {
  if (statement >= 0)
    return statements[statement]!.statement.type ===
    "meeting";
  return of.type === "limit" && of.field === "clearance";
}
