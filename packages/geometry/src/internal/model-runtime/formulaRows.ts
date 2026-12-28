import type { IAutoMovieModelCouplingFormula } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { IFormulaEnclosure } from "./IFormulaEnclosure";
import type { IPreparedFormula } from "./IPreparedFormula";
import { prepareFormula } from "./prepareFormula";

/**
 * Sample a formula over the range of its leader, so that the straight way between two rows
 * misses it by its `within` at most.
 *
 * Affine formulas evaluate only their ends and rest. Nonlinear formulas subdivide until an
 * outward-rounded value and derivative enclosure proves the whole span defined and within
 * tolerance, refusing any span whose domain or deviation cannot be certified.
 *
 * @param range The least and the greatest value of the leader.
 */
export function formulaRows(
  { value, within }: Pick<IAutoMovieModelCouplingFormula, "value" | "within">,
  [least, greatest]: readonly [number, number],
): IJointLaw.IRow[] {
  const prepared: IPreparedFormula = prepareFormula(value);
  const read = (leader: number): IJointLaw.IRow => ({
    leader: leader || 0,
    follower: prepared.read(leader) || 0,
  });
  const ends: readonly number[] =
    least < 0 && greatest > 0 ? [least, 0, greatest] : [least, greatest];
  const anchorRows: readonly IJointLaw.IRow[] = ends.map(read);
  let farthest: number = 0;
  for (const row of anchorRows)
    farthest = Math.max(farthest, Math.abs(row.follower));
  if (prepared.affine) {
    return anchorRows.map((row) =>
      row.leader === 0 && Math.abs(row.follower) <= ROUNDING * farthest
        ? { leader: 0, follower: 0 }
        : row,
    );
  }
  if (within === undefined && farthest === 0) {
    const whole: IFormulaEnclosure = prepared.enclose(least, greatest);
    if (whole.domain === "valid")
      farthest = Math.max(Math.abs(whole.lo), Math.abs(whole.hi));
  }
  const miss: number = within ?? farthest * SHARE;
  const rows: IJointLaw.IRow[] = [anchorRows[0]!];
  for (let i: number = 1; i < anchorRows.length; ++i) {
    const parts: IPart[] = [{ to: anchorRows[i]!, halvings: HALVINGS }];
    for (let part: IPart | undefined = parts.pop(); part; part = parts.pop()) {
      const from: IJointLaw.IRow = rows.at(-1)!;
      const { to, halvings } = part;
      const enc: IFormulaEnclosure = prepared.enclose(from.leader, to.leader);
      if (enc.domain === "undefined")
        throw new RangeError(enc.reason ?? "Formula has no value in the leader's range");
      const bound: number = chordBound(enc, from, to);
      if (enc.domain === "valid" && bound <= miss) {
        rows.push(to);
        continue;
      }
      const midLeader: number = from.leader + 0.5 * (to.leader - from.leader);
      if (
        halvings > 0 &&
        midLeader > from.leader &&
        midLeader < to.leader &&
        rows.length + parts.length < MAX_ROWS
      ) {
        const middle: IJointLaw.IRow = read(midLeader);
        parts.push(
          { to, halvings: halvings - 1 },
          { to: middle, halvings: halvings - 1 },
        );
        continue;
      }
      if (enc.domain !== "valid")
        throw new RangeError("Formula has no value in the leader's range");
      throw new RangeError("Formula cannot be tabulated within its tolerance");
    }
  }
  for (const row of rows)
    farthest = Math.max(farthest, Math.abs(row.follower));
  const bends: IJointLaw.IRow[] = [];
  for (const [index, row] of rows.entries()) {
    const [last, next] = [bends.at(-1), rows[index + 1]];
    // Drop an interior row only when the wider chord stays certified within tolerance.
    if (
      row.leader !== 0 &&
      last &&
      next &&
      missOf(row, last, next, (row.leader - last.leader) / (next.leader - last.leader)) <= ROUNDING * farthest
    ) {
      const wide: IFormulaEnclosure = prepared.enclose(last.leader, next.leader);
      if (wide.domain === "valid" && chordBound(wide, last, next) <= miss)
        continue;
    }
    // The difference of two terms can leave their rounding where the formula gives 0.
    bends.push(
      row.leader === 0 && Math.abs(row.follower) <= ROUNDING * farthest
        ? { leader: 0, follower: 0 }
        : row,
    );
  }
  return bends;
}

/** A part of the range that still waits, from the last emitted row to its end. */
interface IPart {
  readonly to: IJointLaw.IRow;
  readonly halvings: number;
}

/**
 * Certified upper bound on `|f(x) - L(x)|` over `[from.leader, to.leader]` from
 * the value and derivative enclosure.
 */
function chordBound(
  enc: IFormulaEnclosure,
  from: IJointLaw.IRow,
  to: IJointLaw.IRow,
): number {
  if (enc.domain !== "valid") return Infinity;
  const minEnd: number = Math.min(from.follower, to.follower);
  const maxEnd: number = Math.max(from.follower, to.follower);
  const valueBound: number = Math.max(enc.hi - minEnd, maxEnd - enc.lo);
  const width: number = to.leader - from.leader;
  if (width <= 0 || enc.dLo === -Infinity || enc.dHi === Infinity)
    return valueBound;
  const slope: number = (to.follower - from.follower) / width;
  const rise: number = Math.max(0, enc.dHi - slope);
  const fall: number = Math.max(0, slope - enc.dLo);
  const span: number = rise + fall;
  const slopeBound: number =
    span > 0
      ? width * (rise * (fall / span)) * (1 + 16 * Number.EPSILON)
      : 0;
  return Math.min(valueBound, slopeBound);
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

/** The share of the farthest value by which the rows may miss the formula where nothing is stated. */
const SHARE: number = 1 / 5000;

/** Maximum bisection depth so endpoint singularities like sqrt(0) resolve to tolerance. */
const HALVINGS: number = 52;

/** Maximum rows emitted for one formula table before refusing an unresolvable oscillation. */
const MAX_ROWS: number = 16384;

/** The share of the farthest value that counts as rounding. */
const ROUNDING: number = 1e-12;
