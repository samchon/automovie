/**
 * A footprint of two half ellipses sharing a lateral half width: the
 * normalised radius of a point at `(u, v)` from the footprint's centre,
 * the lower half ellipse reaching `lower` below it and the upper one
 * `upper` above.
 *
 * @param u Lateral place from the centre, mm.
 * @param v Place along up from the centre, mm.
 * @param half Lateral half width, mm.
 * @param lower Reach below the centre, mm.
 * @param upper Reach above the centre, mm.
 * @returns The normalised radius.
 */
export function humanTrunkFeatureProfileRho(
  u: number,
  v: number,
  half: number,
  lower: number,
  upper: number,
): number {
  return Math.hypot(u / half, v < 0 ? -v / lower : v / upper);
}
