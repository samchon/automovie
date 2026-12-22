import type { IBodyFreedom } from "./IBodyFreedom";
import { nearestTurn } from "./nearestTurn";

/** Degrees below which another round of turns improves a choice no further. */
const SETTLED: number = 1;

/**
 * The values of a hold's free motions at which attitudes agree best.
 *
 * One turn is best in closed form. Several turns take that form one after the
 * other, each while the others stand, and every step only improves the agreement.
 * A slide turns nothing and stays at zero.
 *
 * @param agreement The sum of the traces at the given values in degrees. As a
 *   function of any one turn it is `A cos + B sin + C`.
 */
export function nearestTurns(
  motions: readonly IBodyFreedom.IMotion[],
  agreement: (values: readonly number[]) => number,
): number[] {
  const values: number[] = motions.map(() => 0);
  const turns: number[] = motions.flatMap(({ type }, i) => type === "turn" ? [i] : []);
  let reached: number = agreement(values);
  for (let moved: boolean = turns.length > 0; moved;) {
    moved = false;
    for (const i of turns) {
      const { least, most } = motions[i]!;
      const before: number = values[i]!;
      const turned = (degrees: number): number => {
        values[i] = degrees;
        return agreement(values);
      };
      values[i] = nearestTurn(turned, least, most);
      const next: number = agreement(values);
      // Where two choices are as good, the turns would otherwise go round for ever.
      if (turns.length > 1 && Math.abs(values[i]! - before) > SETTLED && next > reached + 1e-9) moved = true;
      reached = next;
    }
  }
  return values;
}
