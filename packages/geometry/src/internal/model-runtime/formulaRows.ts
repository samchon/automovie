import type { IAutoMovieModelCouplingFormula } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { readFormula } from "./readFormula";

/**
 * Sample a formula over the range of its leader, so that the straight way between two rows
 * misses it by its `within` at most.
 *
 * A part of the range is halved while the formula lies farther from the straight way at a
 * quarter, the half or three quarters of it. The place of rest is always a row.
 *
 * @param range The least and the greatest value of the leader.
 */
export function formulaRows(
  { value, within }: Pick<IAutoMovieModelCouplingFormula, "value" | "within">,
  [least, greatest]: readonly [number, number],
): IJointLaw.IRow[] {
  const read = (leader: number): IJointLaw.IRow => ({
    leader: leader || 0,
    follower: readFormula(value, leader) || 0,
  });
  const seams: readonly IJointLaw.IRow[] = [...new Set([least, ...(least < 0 && greatest > 0 ? [0] : []), greatest])]
    .flatMap((leader, index, all) => (index === 0
      ? [leader]
      : Array.from({ length: PARTS }, (_, part) => all[index - 1]! + (leader - all[index - 1]!) * ((part + 1) / PARTS))))
    .map(read);
  const farthest: number = Math.max(
    ...seams.map(({ follower }) => Math.abs(follower)),
  );
  const miss: number = within ?? farthest * SHARE;
  const rows: IJointLaw.IRow[] = [seams[0]!];
  for (const seam of seams.slice(1)) {
    const parts: IPart[] = [{ to: seam, middle: between(rows.at(-1)!, seam), halvings: HALVINGS }];
    for (let part: IPart | undefined = parts.pop(); part; part = parts.pop()) {
      const from: IJointLaw.IRow = rows.at(-1)!;
      const { to, middle, halvings } = part;
      if (halvings > 0) {
        // The quarters of a part are the middles of its halves.
        const [before, after] = [between(from, middle), between(middle, to)];
        if ([before, middle, after].some((row, index) => missOf(row, from, to, QUARTERS[index]!) > miss)) {
          parts.push(
            { to, middle: after, halvings: halvings - 1 },
            { to: middle, middle: before, halvings: halvings - 1 },
          );
          continue;
        }
      }
      rows.push(to);
    }
  }
  const bends: IJointLaw.IRow[] = [];
  for (const [index, row] of rows.entries()) {
    const [last, next] = [bends.at(-1), rows[index + 1]];
    // A row on the straight way between its neighbours tells nothing.
    if (row.leader !== 0 && last && next &&
      missOf(row, last, next, (row.leader - last.leader) / (next.leader - last.leader)) <= ROUNDING * farthest) continue;
    // The difference of two terms can leave their rounding where the formula gives 0.
    bends.push(
      row.leader === 0 && Math.abs(row.follower) <= ROUNDING * farthest
        ? { leader: 0, follower: 0 }
        : row,
    );
  }
  return bends;

  /** The row in the middle of two others. */
  function between(from: IJointLaw.IRow, to: IJointLaw.IRow): IJointLaw.IRow {
    return read(from.leader + 0.5 * (to.leader - from.leader));
  }
}

/** A part of the range that still waits, from the last row to its end. */
interface IPart {
  readonly to: IJointLaw.IRow;
  readonly middle: IJointLaw.IRow;
  readonly halvings: number;
}

/** How far a row lies from the straight way between two others, at its share of that way. */
function missOf(
  { follower }: IJointLaw.IRow,
  from: IJointLaw.IRow,
  to: IJointLaw.IRow,
  share: number,
): number {
  return Math.abs(
    follower - from.follower - share * (to.follower - from.follower),
  );
}

/** Equal parts on each side of rest that are looked at before any is halved. */
const PARTS: number = 4;

/** The places of a part that are compared with the straight way. */
const QUARTERS: readonly number[] = [0.25, 0.5, 0.75];

/** The share of the farthest value by which the rows may miss the formula where nothing is stated. */
const SHARE: number = 1 / 5000;

/** How often a part is halved, so that a jump ends in one steep row. */
const HALVINGS: number = 24;

/** The share of the farthest value that counts as rounding. */
const ROUNDING: number = 1e-12;
