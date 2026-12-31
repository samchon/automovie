import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelEquation,
  IAutoMovieModelUnknown,
  IAutoMovieTransform,
} from "@automovie/interface";

import {
  type IMotionKeyFraction,
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { encloseUnitPolynomialRoots } from "../exact-polynomials/solveUnitPolynomialRoots";
import { axis } from "../rigid-transforms/transform/axis";
import { isolatePartConics } from "./isolatePartConics";

type Row = IMotionKeyFraction[];
type Measure = Required<IAutoMovieModelUnknown>;

/**
 * Eliminate linear slides, then isolate a remaining distance on the closed domain.
 *
 * A row holds coefficients of the physical values followed by its constant.
 * Keep exact fractions of the binary64 frame data through elimination and
 * squaring so a double root stays distinct from two crossings or a miss.
 * Leave other blocks to the bounded geometric solver.
 */
export function isolatePartMeasures(
  members: readonly Measure[],
  equations: readonly IAutoMovieModelEquation[],
  base: (anchor: IAutoMovieModelAnchor) => IAutoMovieTransform,
): readonly (readonly number[])[] | undefined {
  const n: number = members.length;
  const columns: Map<string, number> = new Map(members.map(({ id }, i) => [id, i]));
  const linear: Row[] = [];
  const distances: { delta: Row[]; radius: IMotionKeyFraction }[] = [];
  for (const [i, member] of members.entries()) {
    if (member.min !== member.max) continue;
    const row: Row = blank();
    row[i] = MOTION_KEY_ONE;
    row[n] = toMotionKeyFraction(-member.min);
    linear.push(row);
  }
  for (const eq of equations) {
    if (eq.type === "angle" || eq.type === "parallel") return undefined;
    const a = eq.of;
    const b = eq.type === "meet" ? eq.with : eq.type === "on" ? eq.plane : eq.from;
    if (!slides(a) || !slides(b)) return undefined;
    const left = base(a);
    const right = base(b);
    const delta: Row[] = [];
    const plane = eq.type === "on" ? axis(right, "y") : undefined;
    const height: Row = blank();
    for (const key of ["x", "y", "z"] as const) {
      const row: Row = blank();
      row[n] = subtractMotionKeyFractions(
        toMotionKeyFraction(left.translation[key]),
        toMotionKeyFraction(right.translation[key]),
      );
      for (const [side, anchor] of [a, b].entries())
        for (const move of anchor.moves ?? []) {
          if (!("slide" in move)) return undefined;
          const i = columns.get(move.by);
          if (i === undefined) return undefined;
          row[i] = addMotionKeyFractions(
            row[i]!,
            toMotionKeyFraction(side === 0 ? move.slide[key] : -move.slide[key]),
          );
        }
      if (plane) accumulate(height, row, toMotionKeyFraction(plane[key]));
      else delta.push(row);
    }
    if (eq.type === "on") {
      height[n] = subtractMotionKeyFractions(height[n]!, toMotionKeyFraction(eq.height ?? 0));
      linear.push(height);
    } else if (eq.type === "meet") linear.push(...delta);
    else distances.push({ delta, radius: toMotionKeyFraction(eq.distance) });
  }

  // Distances from the same moving point to different centres share all
  // quadratic terms. Subtract their squared equations before pivoting.
  if (n > 1 && distances.length > 1) {
    const common: Map<string, Row> = new Map();
    for (const { delta, radius } of distances) {
      const key = delta.map((row) => row.slice(0, n)
        .map(({ numerator, denominator }) => `${numerator}/${denominator}`).join(",")).join(";");
      const lower = blank();
      lower[n] = subtractMotionKeyFractions(MOTION_KEY_ZERO, multiplyMotionKeyFractions(radius, radius));
      for (const row of delta) {
        const offset = row[n]!;
        if (!offset.numerator) continue;
        lower[n] = addMotionKeyFractions(lower[n]!, multiplyMotionKeyFractions(offset, offset));
        const twice = addMotionKeyFractions(offset, offset);
        for (let i = 0; i < n; i++)
          if (row[i]!.numerator)
            lower[i] = addMotionKeyFractions(lower[i]!, multiplyMotionKeyFractions(row[i]!, twice));
      }
      const first = common.get(key);
      if (first) linear.push(lower.map((value, i) => subtractMotionKeyFractions(value, first[i]!)));
      else common.set(key, lower);
    }
  }

  const pivots: Map<number, Row> = new Map();
  for (const row of linear) {
    reduce(row);
    const i: number = row.findIndex((x) => x.numerator !== 0n);
    if (i === -1) continue;
    if (i === n) return [];
    const divisor = row[i]!;
    for (let k = i; k <= n; k++) row[k] = divideMotionKeyFractions(row[k]!, divisor);
    for (const other of pivots.values()) eliminate(other, row, i);
    pivots.set(i, row);
  }
  if (pivots.size === n) {
    const values = members.map((_, i) => -roundMotionKeyFraction(pivots.get(i)![n]!));
    return inside(values) ? [values] : [];
  }
  if (pivots.size === n - 2 && distances.length > 1) {
    const free = members.map((_, i) => i).filter((i) => !pivots.has(i));
    const u = free[0]!;
    const v = free[1]!;
    for (const { delta } of distances) for (const row of delta) reduce(row);
    const roots = isolatePartConics(members, u, v, distances);
    return roots?.map(([x, y]) => {
      const a = toMotionKeyFraction(x);
      const b = toMotionKeyFraction(y);
      return members.map((_, i) => {
        if (i === u || i === v) return i === u ? x : y;
        const row = pivots.get(i)!;
        return -roundMotionKeyFraction(addMotionKeyFractions(row[n]!,
          addMotionKeyFractions(multiplyMotionKeyFractions(row[u]!, a), multiplyMotionKeyFractions(row[v]!, b))));
      });
    }).filter(inside).sort((x, y) => distance(x) - distance(y));
  }
  if (pivots.size !== n - 1 || !distances.length) return undefined;
  const free: number = members.findIndex((_, i) => !pivots.has(i));
  const { min, max } = members[free]!;
  const low = toMotionKeyFraction(min);
  const width = subtractMotionKeyFractions(toMotionKeyFraction(max), low);
  for (const { delta, radius } of distances) {
    let c = subtractMotionKeyFractions(MOTION_KEY_ZERO, multiplyMotionKeyFractions(radius, radius));
    let b = MOTION_KEY_ZERO;
    let a = MOTION_KEY_ZERO;
    for (const row of delta) {
      reduce(row);
      const origin = addMotionKeyFractions(row[n]!, multiplyMotionKeyFractions(row[free]!, low));
      const step = multiplyMotionKeyFractions(row[free]!, width);
      c = addMotionKeyFractions(c, multiplyMotionKeyFractions(origin, origin));
      b = addMotionKeyFractions(b, multiplyMotionKeyFractions(origin, step));
      a = addMotionKeyFractions(a, multiplyMotionKeyFractions(step, step));
    }
    if (!a.numerator) {
      if (c.numerator) return [];
      continue;
    }
    const roots = encloseUnitPolynomialRoots(
      [c, addMotionKeyFractions(b, b), a], min, max, low, width,
    );
    const positions: number[] = roots.atStart === 0 ? [min] : [];
    for (const r of roots.interior) positions.push(r.start + (r.end - r.start) / 2);
    if (roots.atEnd === 0) positions.push(max);
    return positions.map((t) => {
      const value = toMotionKeyFraction(t);
      return members.map((_, i) => {
        const row: Row | undefined = pivots.get(i);
        return row
          ? -roundMotionKeyFraction(addMotionKeyFractions(row[n]!, multiplyMotionKeyFractions(row[free]!, value)))
          : roundMotionKeyFraction(value);
      });
    }).filter(inside).sort((x, y) => distance(x) - distance(y));
  }
  return undefined;

  function blank(): Row {
    return new Array<IMotionKeyFraction>(n + 1).fill(MOTION_KEY_ZERO);
  }

  function slides(anchor: IAutoMovieModelAnchor): boolean {
    return anchor.part === null && !anchor.contact && !anchor.touch && !anchor.cast &&
      !anchor.nearest && !anchor.spread && !anchor.until && !anchor.facing &&
      !anchor.moves?.some((move) => "turn" in move);
  }

  function reduce(row: Row): void {
    for (const [i, pivot] of pivots) eliminate(row, pivot, i);
  }

  function eliminate(row: Row, pivot: Row, i: number): void {
    if (row[i]!.numerator !== 0n)
      accumulate(row, pivot, subtractMotionKeyFractions(MOTION_KEY_ZERO, row[i]!));
  }

  function accumulate(target: Row, row: Row, factor: IMotionKeyFraction): void {
    if (!factor.numerator) return;
    for (let i = 0; i <= n; i++)
      if (row[i]!.numerator)
        target[i] = addMotionKeyFractions(target[i]!, multiplyMotionKeyFractions(factor, row[i]!));
  }

  function inside(values: readonly number[]): boolean {
    return members.every(({ min, max }, i) => values[i]! >= min && values[i]! <= max);
  }

  function distance(values: readonly number[]): number {
    let sum: number = 0;
    for (const [i, { start, min, max }] of members.entries()) {
      if (min === max) continue;
      const d: number = (values[i]! - start) / (max - min);
      sum += d * d;
    }
    return sum;
  }
}
