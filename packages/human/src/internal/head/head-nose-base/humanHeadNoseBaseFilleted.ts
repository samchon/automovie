/**
 * Height of the nose's base over the lip at a distance above the base's line:
 * the lip and the base plane, rising forward at an angle, joined by a circle
 * of a radius tangent to both, the nose's own blend width, and a tail of
 * height h is cut where the circle has risen to h.
 *
 * @param above Distance above the base's line, millimetres.
 * @param angle The columella's angle, radians.
 * @param radius The circle's radius, millimetres.
 * @returns Height in millimetres.
 */
export function humanHeadNoseBaseFilleted(
  above: number,
  angle: number,
  radius: number,
): number {
  const reach: number = radius / Math.tan(Math.PI / 4 + angle / 2);
  if (above <= -reach) return 0;
  if (above >= reach * Math.sin(angle)) return above / Math.tan(angle);
  return radius - Math.sqrt(Math.max(0, radius ** 2 - (above + reach) ** 2));
}
