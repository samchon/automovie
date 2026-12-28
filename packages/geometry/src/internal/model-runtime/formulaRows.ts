import type { IAutoMovieModelCouplingFormula } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { adjacentFloat64 } from "../binary64/binary64Operations";
import type { IFormulaEnclosure } from "./IFormulaEnclosure";
import type { IPreparedFormula } from "./IPreparedFormula";
import { prepareFormula } from "./prepareFormula";

/**
 * Sample a formula over the range of its leader, so that the straight way between two rows
 * misses it by its `within` at most.
 *
 * Affine formulas evaluate only their ends and rest. Piecewise-affine (`min`/`max`) formulas
 * split directly at their exact crossing kinks, and globally quadratic formulas use the exact
 * chord-deviation bound `|a| h^2 / 4`, both certified against domain and internal overflow.
 * General nonlinear formulas subdivide until an outward-rounded value and derivative enclosure
 * proves the whole span defined and within tolerance, refusing any span whose domain or
 * deviation cannot be certified.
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
  const snapRest = (row: IJointLaw.IRow): IJointLaw.IRow =>
    row.leader === 0 && Math.abs(row.follower) <= ROUNDING * farthest
      ? { leader: 0, follower: 0 }
      : row;
  if (prepared.affine) return anchorRows.map(snapRest);
  const whole: IFormulaEnclosure | null =
    prepared.quadratic !== undefined ||
    prepared.piecewiseAffineKinks !== undefined ||
    (within === undefined && farthest === 0)
      ? prepared.enclose(least, greatest)
      : null;
  if (within === undefined && farthest === 0 && whole?.domain === "valid")
    farthest = Math.max(Math.abs(whole.lo), Math.abs(whole.hi));
  const miss: number = within ?? farthest * SHARE;

  // Piecewise-affine (`min`/`max` of affines): emit exact crossing knots once whole-range
  // enclosure certifies domain validity and absence of internal overflow.
  if (
    prepared.piecewiseAffineKinks !== undefined &&
    whole !== null &&
    whole.domain === "valid" &&
    miss >= 0
  ) {
    const slopeSpan: number = whole.dHi - whole.dLo;
    const rawKnots: number[] = [...ends];
    let certified: boolean = Math.abs(slopeSpan) < Infinity;
    for (const kink of prepared.piecewiseAffineKinks) {
      if (kink <= least || kink >= greatest) continue;
      const ulp: number = Math.max(
        kink - adjacentFloat64(kink, false),
        adjacentFloat64(kink, true) - kink,
      );
      if (0.5 * slopeSpan * ulp > miss) {
        certified = false;
        break;
      }
      rawKnots.push(kink);
    }
    if (certified) {
      rawKnots.sort((a, b) => a - b);
      const knots: number[] = [];
      for (const k of rawKnots) {
        if (knots.length === 0 || k > knots[knots.length - 1]!) knots.push(k);
      }
      const knotRows: IJointLaw.IRow[] = knots.map(read);
      for (const row of knotRows)
        farthest = Math.max(farthest, Math.abs(row.follower));
      return knotRows.map(snapRest);
    }
  }

  // Globally quadratic (`a x^2 + b x + c`): exact maximum chord error on width `h` is
  // `|a| h^2 / 4`, certified with outward rounding and endpoint evaluation padding.
  if (
    prepared.quadratic !== undefined &&
    whole !== null &&
    whole.domain === "valid" &&
    miss > 0
  ) {
    const absA: number = Math.abs(prepared.quadratic.a);
    const absAHi: number = adjacentFloat64(absA, true);
    const evalPad: number =
      16 * Number.EPSILON * Math.max(Math.abs(whole.lo), Math.abs(whole.hi), 1);
    if (evalPad < miss) {
      const counts: number[] = [];
      let totalSegments: number = 0;
      let certified: boolean = true;
      for (let i: number = 1; i < anchorRows.length; ++i) {
        const span: number = anchorRows[i]!.leader - anchorRows[i - 1]!.leader;
        const rawN: number = Math.ceil(span * Math.sqrt(absA / (4 * miss)));
        let n: number = Math.max(1, rawN);
        const fits = (k: number): boolean => {
          const h: number = adjacentFloat64(span / k, true);
          const h2: number = adjacentFloat64(h * h, true);
          const err: number = adjacentFloat64((absAHi * h2) / 4, true);
          return err + evalPad <= miss;
        };
        if (n <= MAX_ROWS && !fits(n)) ++n;
        if (!(n >= 1 && n <= MAX_ROWS && fits(n))) {
          certified = false;
          break;
        }
        counts.push(n);
        totalSegments += n;
        if (totalSegments >= MAX_ROWS) {
          certified = false;
          break;
        }
      }
      if (certified) {
        const quadRows: IJointLaw.IRow[] = [anchorRows[0]!];
        for (let i: number = 1; i < anchorRows.length; ++i) {
          const from: IJointLaw.IRow = anchorRows[i - 1]!;
          const to: IJointLaw.IRow = anchorRows[i]!;
          const n: number = counts[i - 1]!;
          const span: number = to.leader - from.leader;
          for (let j: number = 1; j < n; ++j)
            quadRows.push(read(from.leader + (span * j) / n));
          quadRows.push(to);
        }
        for (const row of quadRows)
          farthest = Math.max(farthest, Math.abs(row.follower));
        return quadRows.map(snapRest);
      }
    }
  }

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
