import type { IAutoMovieModelYieldSheet } from "@automovie/interface";

import type { ModelIssues } from "./ModelIssues";

/** Reject a faulty bound as a whole so a requested guarantee cannot become an estimate. */
export function checkSheetAccuracy(
  accuracy: IAutoMovieModelYieldSheet.ISurfaceAccuracy,
  path: readonly (string | number)[],
  issues: ModelIssues,
): boolean {
  let valid: boolean = true;
  check("traction", accuracy.traction, "N/m");
  check("compliance", accuracy.compliance, "m/N");
  if (accuracy.tangentVariation !== undefined)
    check("tangentVariation", accuracy.tangentVariation, "1/m");
  check("nodalError", accuracy.nodalError, "m");
  return valid;

  function check(
    name: keyof IAutoMovieModelYieldSheet.ISurfaceAccuracy,
    value: number,
    unit: string,
  ): void {
    if (value >= 0) return;
    valid = false;
    issues.tell(
      "model.yields",
      "range",
      [...path, "accuracy", name],
      `Expected a nonnegative upper bound in ${unit} for the scaled sheet over the entire motion.`,
      value,
    );
  }
}
