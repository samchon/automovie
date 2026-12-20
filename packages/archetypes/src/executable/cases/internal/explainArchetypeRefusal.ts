import type { IAutoMovieCompilerFinding } from "@automovie/interface";

/** Preserve each authored field and its compiler explanation in traversal order. */
export function explainArchetypeRefusal(
  refused: { readonly errors: readonly IAutoMovieCompilerFinding[] },
): string {
  return refused.errors.map(({ path, reason }) => `${path} — ${reason}`).join("; ");
}
