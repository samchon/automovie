/**
 * Bloss's curvature share at a ratio of the easement, `3t² − 2t³`: 0 and 1 at
 * the ends with zero slope there.
 */
export function blossCurvatureShare(ratio: number): number {
  return ratio * ratio * (3 - 2 * ratio);
}
