/**
 * Way from the middle of the body to the skin of each leg where the two meet, in millimetres. It stays over the radius
 * that rounds the two where they join (`0.0514 * leg.girdle`).
 *
 * @param girth Tape round one thigh, in millimetres.
 */
export function clearHumanThigh(girth: number): number {
  return 0.055 * girth / (2 * Math.PI) + 2;
}
