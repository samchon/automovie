/**
 * Find the rate of one turn with which the touches that it serves do not slip.
 *
 * One touch asks for its speed over its lever, which is the way over the radius. Where several
 * ask for different rates, each counts by the square of its lever.
 *
 * @param levers Speed that one unit of the rate gives at each touch.
 * @param speeds Speed at each touch without the turn.
 * @param size The greatest lever that the turn could have, beside which a smaller one is
 *   rounding.
 * @returns The rate, 0 where the turn moves no touch.
 */
export function shareTurn(
  levers: readonly number[],
  speeds: readonly number[],
  size: number,
): number {
  let [asked, weight]: [number, number] = [0, 0];
  levers.forEach((lever: number, index: number): void => {
    asked -= lever * speeds[index]!;
    weight += lever * lever;
  });
  return Math.sqrt(weight) <= NOTHING * size ? 0 : asked / weight;
}

/** Share of the greatest lever below which one is rounding. */
const NOTHING: number = 1e-9;
