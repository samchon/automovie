/*
 * Bloss's curvature share at a share of the easement, `3t² − 2t³`: 0 and 1 at
 * the ends with zero slope there.
 */
export function blossCurvatureShare(share: number): number {
  return share * share * (3 - 2 * share);
}
