import type {
  AutoMovieExportFeature,
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
} from "@automovie/interface";

import type { IExportPolicy } from "./IExportPolicy";
import { exportError } from "./exportError";

/**
 * Require a grant for one changed feature, scoped to its exact source path
 * or to every source. A preserved feature needs no grant.
 */
export function checkExportGrant(
  policy: IExportPolicy,
  source: readonly string[],
  feature: AutoMovieExportFeature,
  status: IAutoMovieExportOutcome["status"],
  errors: IAutoMovieExportError[],
): void {
  if (status === "preserved"
    || policy.grants.has(JSON.stringify([feature, status, source]))
    || policy.grants.has(JSON.stringify([feature, status, null]))) return;
  errors.push(
    exportError(
      "loss",
      JSON.stringify(source),
      feature,
      "An explicit " + status + " grant",
      "This delivery would change a feature without permission.",
      "Preserve the feature or authorize this loss for this source.",
    ),
  );
}
