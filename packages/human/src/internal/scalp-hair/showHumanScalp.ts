/**
 * Share of the scalp that shows between the hairs of a parted cut.
 *
 * Hair leaves a part and a front hairline to one side, so the first hairs lie
 * bare and each step inward adds the hairs rooted before it. At two hairs per
 * square millimetre of 67 micrometres each, they lie once over the scalp after
 * 7.5 mm. The share that shows falls by e over half of that, since a covered
 * hair's root can also be its widest part and still hide.
 *
 * @param x Follicle forward of the centre of the head, metres.
 * @param y Follicle over it.
 * @param z Follicle to its right.
 * @param edge Distance inside the hairline, metres.
 */
export function showHumanScalp(
  x: number,
  y: number,
  z: number,
  edge: number,
): number {
  const part: number = y > 0.045
    ? Math.hypot(Math.max(0, END - x), z)
    : Infinity;
  const front: number = x > 0 ? Math.max(0, edge) : Infinity;
  return Math.exp(-Math.min(part, front) / FADE);
}

/** Where the part ends behind the crown, metres. */
const END: number = -0.04;

/** Way over which the hair covers its own roots, metres. */
const FADE: number = 0.00375;
