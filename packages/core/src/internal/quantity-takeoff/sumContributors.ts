import type { IAutoMovieQuantityContributor } from "@automovie/interface";

/*
 * Fold every contributor's already-rounded value in list order, preserving the
 * same accounting for total and omitted suffix. O(N) binary64 summation uses
 * constant extra storage and can round or overflow; no list or sum is retained
 * between findings.
 */
export function sumContributors(
  entries: readonly IAutoMovieQuantityContributor[],
): number {
  return entries.reduce(
    (total: number, entry: IAutoMovieQuantityContributor): number =>
      total + entry.value,
    0,
  );
}
