/**
 * Way from the middle of the body to the skin of each leg where the two meet, in millimetres.
 *
 * It keeps some room beside the radius of their join, but no more than closes when the person stands, or light would show
 * between the thighs of everybody.
 *
 * @param girth Tape round one thigh, in millimetres.
 * @param closes Way by which the skin comes in there until the ankle stands under the hip.
 */
export function clearHumanThigh(
  girth: number,
  closes: number = Infinity,
): number {
  const join: number = JOIN * girth / (2 * Math.PI);
  return Math.max(join, Math.min(join + ROOM, closes));
}
/** Own: a little over the radius that rounds the two legs where they join (`0.0514 * leg.girdle`), against the mean radius of the thigh. */
const JOIN: number = 0.055;

/** Room beside that radius, in millimetres. */
const ROOM: number = 2;
