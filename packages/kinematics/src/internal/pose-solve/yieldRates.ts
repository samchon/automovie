import { RANKED_LIMITS } from "../ranked-program/RANKED_LIMITS";
import type { IPoseProblem } from "./IPoseProblem";
import type { IRateRow } from "./IRateRow";
import { prepareBalance } from "./prepareBalance";
import { softenRows } from "./softenRows";

/**
 * Tell how much each row gives way that has no leverage on the rates.
 *
 * No turn of the knee holds the foot of a leg that is stretched out. Its rates alone would still
 * keep the foot, at any speed that this takes, and the curve through such a rate leaves every
 * range. A rate leads the way of a value only while its line and the way agree. So each row is
 * asked for the turn that moves its value by one tolerance and keeps all others of its rank and
 * of the stronger ones. Where the way bends off by more than a tolerance on this turn, the row is
 * damped, by nothing at the border and wholly where no turn is left.
 *
 * A row that repeated a damped one stands alone then, so the rows are asked again until each has
 * its leverage. The stronger of two rows on one joint keeps it that way.
 *
 * @param ranks Rows that hold the rates, the strongest rank first. Those of a rank are met together,
 *   and of rows that say the same the first one counts.
 * @param softness What is known of the softness already, by row over all ranks, or `null`.
 * @param balance The balance of all these rows while none is soft, or `null`.
 * @returns The softness of every row for {@link softenRows}, or `null` where no row gives way
 *   by more than before.
 * @reference [Nakamura and Hanafusa 1986](https://doi.org/10.1115/1.3143764): the inverse is damped near singular postures only.
 */
export function yieldRates(
  freedoms: IPoseProblem["freedoms"],
  ranks: readonly (readonly Pick<IRateRow, "change" | "sharpness">[])[],
  softness: Float64Array | null,
  balance: ReturnType<typeof prepareBalance> | null,
  weights: Float64Array,
  free: Uint8Array,
  work?: IPoseProblem["work"],
): Float64Array | null {
  const changes: readonly Float64Array[] = ranks.flatMap((rows) =>
    rows.map(({ change }) => change),
  );
  const soft: Float64Array = softness?.slice() ??
    new Float64Array(changes.length);
  let isSoft: boolean = softness !== null;
  let more: boolean = false;
  /** The balance of the first rows, as soft as they are by now. */
  const balanceOf = (count: number): ReturnType<typeof prepareBalance> => {
    if (!isSoft && count === changes.length && balance !== null) return balance;
    const wide: readonly Float64Array[] = softenRows(
      changes.slice(0, count),
      soft.subarray(0, count),
    );
    const width: number = wide[0]!.length;
    return prepareBalance(
      wide,
      Float64Array.from(
        { length: width },
        (_, place: number): number => weights[place] ?? 1,
      ),
      Uint8Array.from(
        { length: width },
        (_, place: number): number => free[place] ?? 1,
      ),
      undefined,
      work,
    );
  };

  let first: number = 0;
  for (const rows of ranks) {
    const last: number = first + rows.length;
    let above: ReturnType<typeof prepareBalance> | null | undefined;
    const stronger = (): ReturnType<typeof prepareBalance> | null =>
      (above === undefined ? (above = first === 0 ? null : balanceOf(first)) : above);
    for (let weak: boolean = rows.some(
      ({ sharpness }) => sharpness > 0,
    ); weak;) {
      weak = false;
      const now: ReturnType<typeof prepareBalance> = balanceOf(last);
      for (const [index, { sharpness }] of rows.entries()) {
        const place: number = first + index;
        if (sharpness === 0 || soft[place] !== 0) continue;
        if (now.repeats[place] === 1) {
          // The ranked solve works on slopes. Squaring them in the Gram matrix can hide
          // the last independent direction of a nearly straight chain.
          if (balance === null) {
            const give = remainingSlope(
              changes,
              last,
              place,
              now,
              stronger,
              weights,
              free,
              freedoms,
              sharpness,
            );
            if (give > 0) {
              soft[place] = give;
              weak = true;
            }
          }
          continue;
        }
        const loads: Float64Array = now.load(
          Float64Array.from(
            { length: last },
            (_, other: number): number => (other === place ? 1 : 0),
          ),
        );
        const step: Float64Array = now.pull(loads);
        const turn: number = freedoms.reduce((
          most: number,
          { kind },
          unknown: number,
        ): number =>
          (kind === "turn" || kind === "spin" ? Math.max(most, Math.abs(step[unknown]!)) : most), 0);
        const excess: number = turn * turn * sharpness - 1;
        if (excess <= 0) continue;
        soft[place] = Math.sqrt(excess / loads[place]!);
        weak = true;
      }
      if (!weak) continue;
      isSoft = true;
      more = true;
    }
    first = last;
  }
  return more ? soft : null;
}

/**
 * Project the pull of one row off the independent rows, without subtracting squared lengths.
 * If the remainder is d and its weighted square is e, the step for one tolerance is d/e
 * and its load is 1/e. The extra columns of softened rows have unit cost and zero initial pull.
 *
 * @param stronger The balance of the rows of the stronger ranks alone, or `null` without any.
 */
function remainingSlope(
  changes: readonly Float64Array[],
  last: number,
  place: number,
  balance: ReturnType<typeof prepareBalance>,
  stronger: () => ReturnType<typeof prepareBalance> | null,
  weights: Float64Array,
  free: Uint8Array,
  freedoms: IPoseProblem["freedoms"],
  sharpness: number,
): number {
  const row = changes[place]!;
  const pull = row.map((share, u) => free[u] === 1 ? share / weights[u]! : 0);
  const along = (change: Float64Array): number =>
    change.reduce((sum, share, u) => sum + share * pull[u]!, 0);
  const size = along(row);
  if (size === 0) return 0;
  /** What is left of the pull behind the first rows. */
  const leave = (count: number, rows: ReturnType<typeof prepareBalance>): { square: number; turn: number } => {
    const held = rows.pull(
      rows.load(
        Float64Array.from({ length: count }, (_, i) => along(changes[i]!)),
      ),
    );
    let square = 0;
    let turn = 0;
    for (let u = 0; u < held.length; ++u) {
      const amount = (pull[u] ?? 0) - held[u]!;
      square += amount * amount * (weights[u] ?? 1);
      const kind = freedoms[u]?.kind;
      if (kind === "turn" || kind === "spin")
        turn = Math.max(turn, Math.abs(amount));
    }
    return { square, turn };
  };
  const implied = RANKED_LIMITS.implied * RANKED_LIMITS.implied * size;
  const { square, turn } = leave(last, balance);
  if (square <= implied) {
    // Rows of one rank are met together, so one that only repeats its peers
    // keeps its share in their common answer.
    const above = stronger();
    if (above === null || leave(above.repeats.length, above).square > implied) return 0;
    // A row that stronger ones imply and that has negligible leverage even
    // alone must still be softened, so the ranked program cannot divide
    // roundoff by a 1e-14 residual slope.
    let ownTurn: number = 0;
    for (let u = 0; u < freedoms.length; ++u) {
      const kind = freedoms[u]!.kind;
      if (kind === "turn" || kind === "spin")
        ownTurn = Math.max(ownTurn, Math.abs(pull[u]!));
    }
    return ownTurn * ownTurn * sharpness > size * size
      ? Math.sqrt(Math.max(0, (ownTurn * ownTurn * sharpness) / size - size))
      : 0;
  }
  return Math.sqrt(Math.max(0, turn * turn * sharpness / square - square));
}
