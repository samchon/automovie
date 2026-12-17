/**
 * A height at a share of the crotch-to-cervicale span.
 *
 * @param crotch Crotch height, mm.
 * @param cervicale Cervicale height, mm.
 * @param share Share of the span, 0 at the crotch and 1 at cervicale.
 * @returns The height, mm.
 */
export function humanTrunkLandmarksAt(
  crotch: number,
  cervicale: number,
  share: number,
): number {
  return crotch + share * (cervicale - crotch);
}
