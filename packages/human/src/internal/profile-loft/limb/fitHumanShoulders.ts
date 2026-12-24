/**
 * How far the skin of the upper back lies behind that of the form, so that the tape
 * from shoulder point to shoulder point over the back neck point reads the person's.
 *
 * The bones hold the shoulder points apart and the girths of the trunk stay, so the
 * tape has only the roundness of the upper back to follow. It grows with it. The false
 * position keeps the answer between two ends. Where no such back has the width, the
 * nearest one stands.
 *
 * @param width Width that was asked for, in millimetres.
 * @param tape Reads the width of the body whose upper back lies this far behind, as a share of the mean radius.
 * @param miss Told of the width that the nearest body has.
 */
export function fitHumanShoulders(
  width: number, tape: (back: number) => number, miss?: (drawn: number) => void,
): number {
  let [low, below]: [number, number] = [0, tape(0) - width];
  if (Math.abs(below) <= TOLERANCE) return low;
  let high: number = below < 0 ? ROUND : -ROUND;
  let above: number = tape(high) - width;
  let [best, least]: [number, number] = Math.abs(above) < Math.abs(below) ? [high, above] : [low, below];
  let held: number = 0;
  for (let round: number = 0; round < ROUNDS && below * above < 0 && Math.abs(least) > TOLERANCE; ++round) {
    const back: number = low + (high - low) * below / (below - above);
    const error: number = tape(back) - width;
    if (Math.abs(error) < Math.abs(least)) [best, least] = [back, error];
    if (error * below > 0) {
      [low, below] = [back, error];
      if (held > 0) above /= 2;
      held = 1;
    } else {
      [high, above] = [back, error];
      if (held < 0) below /= 2;
      held = -1;
    }
  }
  if (Math.abs(least) > TOLERANCE) miss?.(width + least);
  return best;
}

/** Tapes that agree this closely, in millimetres, are the same to a tailor. */
const TOLERANCE: number = 0.1;

/** ESTIMATE: about 3 cm on an adult, between a flat upper back and a round one. */
const ROUND: number = 0.25;

const ROUNDS: number = 20;
