/**
 * Largest mesiodistal half width of a crown's section that stays behind a
 * plane.
 *
 * Each quarter of a held section, from its mesiodistal extreme to its labial
 * or lingual reach, is a rational quadratic arc of weight `w = s / (1 - s)`
 * for the shoulder `s` (`AutoMovieGeometryViewSection`). Write `A` and `B` for
 * the projections of the half width and of the reach on the plane's normal,
 * and `d` for the plane's distance from the section's centre. Divided by
 * `(1 - t)^2` at `u = t / (1 - t)`, the arc stays behind the plane while
 * `(d - A) + 2w(d - A - B)u + (d - B)u^2 >= 0` for every `u >= 0`. At
 * tangency the discriminant vanishes, which gives `A = d - q^2` with
 * `q = 2wB / (sqrt(d - B + 4w^2 B) + sqrt(d - B))`
 * (docs/sources/makehuman-oral-proxies.md).
 *
 * @param distance The plane's distance from the section's centre, mm.
 * @param across The normal's projection on the mesiodistal axis, positive.
 * @param reach The section's labial or lingual reach on the normal's side,
 *   times the normal's projection on the labial axis, mm, nonnegative.
 * @param shoulder The section's conic shoulder.
 * @returns The half width, mm.
 */
export function humanMouthArchTangentHalf(
  distance: number,
  across: number,
  reach: number,
  shoulder: number,
): number {
  if (distance <= reach)
    throw new Error(`a contact plane ${distance} mm off cuts the section's reach ${reach} mm`);
  const w: number = shoulder / (1 - shoulder);
  const q: number =
    (2 * w * reach) /
    (Math.sqrt(distance - reach + 4 * w * w * reach) +
      Math.sqrt(distance - reach));
  return (distance - q * q) / across;
}
