import type { IAutoMovieModelFriction } from "@automovie/interface";

import type { ModelIssues } from "./ModelIssues";

/** Refuse a repeated pair and coefficients no test could have measured. */
export function checkFriction(
  pairs: readonly IAutoMovieModelFriction[], path: readonly (string | number)[], issues: ModelIssues,
): void {
  const seen: Set<string> = new Set();
  for (const [index, pair] of pairs.entries()) {
    if (seen.has(pair.against))
      issues.fail("model.friction", "duplicate", [...path, index, "against"], "State each material once.", pair.against);
    seen.add(pair.against);
    if (pair.kinetic < 0 || pair.kinetic > pair.static)
      issues.fail("model.friction", "range", [...path, index, "kinetic"],
        "Expected a coefficient from zero to the static one.", pair.kinetic);
  }
}
