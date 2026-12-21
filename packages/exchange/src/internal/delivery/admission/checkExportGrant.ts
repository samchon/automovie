import type {
  AutoMovieExportFeature,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
} from "@automovie/interface";

import { exportError } from "./exportError";

function sameSourcePath(
  a: readonly string[],
  b: readonly string[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Require a grant for one changed feature, scoped to its exact source path
 * or to every source. A preserved feature needs no grant.
 */
export function checkExportGrant(
  grants: readonly IAutoMovieExportOptions.IGrant[],
  source: readonly string[],
  feature: AutoMovieExportFeature,
  status: IAutoMovieExportOutcome["status"],
  errors: IAutoMovieExportError[],
): void {
  if (
    status === "preserved" ||
    grants.some(
      (grant: IAutoMovieExportOptions.IGrant): boolean =>
        grant.feature === feature &&
        grant.loss === status &&
        (grant.source === null || sameSourcePath(grant.source, source)),
    )
  )
    return;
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
