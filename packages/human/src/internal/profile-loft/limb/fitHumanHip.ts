/**
 * Girth from which the trunk and the thighs have to be drawn so that a tape
 * round all three reads the person's hip.
 *
 * The hip joints keep their distance whatever the girth is, so the tape grows
 * more slowly than the parts. The secant method finds the girth. Where no body
 * between the joints has the hip, the nearest one stands.
 *
 * @param hip Girth that was asked for, in millimetres.
 * @param tape Reads the hip of the body that is drawn from a girth.
 * @param miss Told of the hip that the nearest body has.
 */
export function fitHumanHip(
  hip: number,
  tape: (girth: number) => number,
  miss?: (drawn: number) => void,
): number {
  let [last, error]: [number, number] = [hip, tape(hip) - hip];
  let girth: number = hip - error;
  let [best, least]: [number, number] = [last, error];
  for (let round: number = 0; round < ROUNDS; ++round) {
    if (Math.abs(error) <= TOLERANCE) return last;
    const now: number = tape(girth) - hip;
    const slope: number = (now - error) / (girth - last);
    [last, error] = [girth, now];
    if (Math.abs(error) < Math.abs(least)) [best, least] = [last, error];
    // Two rounds at one girth leave no slope.
    if (slope <= 0 || Number.isNaN(slope)) break;
    girth -= now / slope;
  }
  if (Math.abs(least) > TOLERANCE) miss?.(hip + least);
  return best;
}
/** Tapes that agree this closely, in millimetres, are the same to a tailor. */
const TOLERANCE: number = 0.05;

const ROUNDS: number = 20;
