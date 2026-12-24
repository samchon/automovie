import type { IAutoMovieModelFriction } from "@automovie/interface";

import type { ModelIssues } from "./ModelIssues";

/**
 * The pairs that a test could have measured. A repeated one and one with coefficients no
 * test could have measured are told and left out.
 */
export function checkFriction(
  pairs: readonly IAutoMovieModelFriction[], path: readonly (string | number)[], issues: ModelIssues,
): readonly IAutoMovieModelFriction[] {
  const seen: Set<string> = new Set();
  const kept: readonly IAutoMovieModelFriction[] = pairs.filter(
    (pair, index) => {
      if (seen.has(pair.against)) {
        issues.tell(
          "model.friction",
          "duplicate",
          [...path, index, "against"],
          "State each material once.",
          pair.against,
        );
        return false;
      }
      if (pair.kinetic < 0 || pair.kinetic > pair.static) {
        issues.tell(
          "model.friction",
          "range",
          [...path, index, "kinetic"],
          "Expected a coefficient from zero to the static one.",
          pair.kinetic,
        );
        return false;
      }
      seen.add(pair.against);
      return true;
    },
  );
  return kept.length === pairs.length ? pairs : kept;
}
