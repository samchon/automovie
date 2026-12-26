import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import { prepareBalance } from "./prepareBalance";

/**
 * Find rates that keep some rows, where a row without leverage gives way.
 *
 * No turn of the knee holds the foot of a leg that is stretched out. Its rates alone would still
 * keep the foot, at any speed that this takes, and the curve through such a rate leaves every
 * range. A rate leads the way of a value only while its line and the way agree. So each row is
 * asked for the turn that moves its value by one tolerance and keeps all others. Where the way
 * bends off by more than a tolerance on this turn, the row is damped, by nothing at the border
 * and wholly where no turn is left.
 *
 * A row that repeated a damped one stands alone then, so the rows are asked again until each has
 * its leverage. The stronger of two rows on one joint keeps it that way.
 *
 * @param balance The balance of these rows.
 * @param right Change per second that each row lacks, in tolerances.
 * @returns What the rates of all unknowns add, or `null` where every row has its leverage.
 * @reference [Nakamura and Hanafusa 1986](https://doi.org/10.1115/1.3143764): the inverse is damped near singular postures only.
 */
export function yieldRates(
  { freedoms, bodies }: Pick<IPoseProblem, "bodies" | "freedoms">,
  rows: readonly { readonly row: IPoseRow | null; readonly change: Float64Array }[],
  balance: ReturnType<typeof prepareBalance>,
  right: Float64Array,
  weights: Float64Array,
  free: Uint8Array,
): Float64Array | null {
  const count: number = freedoms.length;
  const reach: number = bodies.reduce((most: number, one): number => Math.max(most, one.reach), 0);
  const damping: Float64Array = new Float64Array(rows.length);
  /** What a damped row lacks counts as one more unknown that this row alone has. */
  const widen = (of: ArrayLike<number>, more: (place: number) => number): Float64Array =>
    Float64Array.from({ length: count + rows.length }, (_, place: number): number => (place < count ? of[place]! : more(place - count)));
  let now: ReturnType<typeof prepareBalance> = balance;
  for (;;) {
    let weak: boolean = false;
    for (const [index, { row }] of rows.entries()) {
      if (row === null || damping[index] !== 0 || now.repeats[index] === 1) continue;
      const loads: Float64Array = now.load(Float64Array.from(rows, (_, other: number): number => (other === index ? 1 : 0)));
      const step: Float64Array = now.pull(loads);
      const turn: number = freedoms.reduce((most: number, { kind }, unknown: number): number =>
        (kind === "turn" || kind === "spin" ? Math.max(most, Math.abs(step[unknown]!)) : most), 0);
      // The way of a point leaves its line by half its arm for a squared radian, an angle by half a radian.
      const arm: number = row.unit === "deg" ? DEGREE : reach;
      const excess: number = (turn * turn * arm) / (2 * row.tolerance) - 1;
      if (excess <= 0) continue;
      damping[index] = excess / loads[index]!;
      weak = true;
    }
    if (!weak) break;
    now = prepareBalance(
      rows.map(({ change }, index: number): Float64Array =>
        widen(change, (other) => (other === index ? Math.sqrt(damping[index]!) : 0)),
      ),
      widen(weights, () => 1),
      Uint8Array.from(widen(free, () => 1)),
    );
  }
  return now === balance ? null : now.pull(now.load(right)).slice(0, count);
}

const DEGREE: number = 180 / Math.PI;
