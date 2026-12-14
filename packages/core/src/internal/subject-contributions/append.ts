import type { IAutoMovieSubjectContribution } from "@automovie/interface";

import type { IMerged } from "./IMerged";

/*
 * Append one contribution field's entries to the merged field of the same key,
 * creating that field's array on its first entries.
 */
export function append<K extends keyof IAutoMovieSubjectContribution>(
  merged: IMerged,
  key: K,
  values: readonly NonNullable<IAutoMovieSubjectContribution[K]>[number][],
): void {
  const bucket: NonNullable<IMerged[K]> = (merged[key] ??= []);
  bucket.push(...values);
}
