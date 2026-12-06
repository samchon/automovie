import type { IAutoMovieSubjectContribution } from "@automovie/interface";
import { append } from "./append";
import { CONTRIBUTION_KEYS } from "./CONTRIBUTION_KEYS";
import type { IMerged } from "./IMerged";

export function mergeContributions(
  contributions: readonly IAutoMovieSubjectContribution[],
): IAutoMovieSubjectContribution {
  const merged: IMerged = {};
  for (const contribution of contributions)
    for (const key of CONTRIBUTION_KEYS) {
      const values: IAutoMovieSubjectContribution[keyof IAutoMovieSubjectContribution] =
        contribution[key];
      if (values === undefined || values.length === 0) continue;
      append(merged, key, values);
    }
  return merged;
}
