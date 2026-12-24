/** Tapes that agree this closely, in millimetres, are the same to a tailor. */
const TOLERANCE: number = 0.05;
const ROUNDS: number = 20;

/**
 * Girth from which the trunk and the thighs have to be drawn so that a tape
 * round all three reads the person's hip.
 *
 * The hip joints keep their distance whatever the girth is, so the tape grows
 * more slowly than the parts. The secant method finds the girth.
 *
 * @param hip Girth that was asked for, in millimetres.
 * @param tape Reads the hip of the body that is drawn from a girth.
 */
export function fitHumanHip(hip: number, tape: (girth: number) => number): number {
  let [last, error]: [number, number] = [hip, tape(hip) - hip];
  let girth: number = hip - error;
  for (let round: number = 0; round < ROUNDS; ++round) {
    if (Math.abs(error) <= TOLERANCE) return last;
    const now: number = tape(girth) - hip;
    const slope: number = (now - error) / (girth - last);
    [last, error] = [girth, now];
    if (!(slope > 0)) break;
    girth -= now / slope;
  }
  throw new RangeError("No body between these hip joints has the hip that was asked for.");
}
