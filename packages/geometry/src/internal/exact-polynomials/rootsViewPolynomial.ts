import { bracketedNewton } from "../numeric-search/bracketedSearch/bracketedNewton";
import { quadraticRoots } from "../polynomial-roots/quadraticRoots";
import { STATION_RESOLUTION } from "./STATION_RESOLUTION";
import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  toMotionKeyFraction,
} from "./motionKeyFraction";
import { encloseUnitPolynomialRoots } from "./solveUnitPolynomialRoots";
import type { IGridRoots } from "./solveUnitPolynomialRoots/IGridRoots";

/** A derivative, scaled so that its largest coefficient is one. */
interface IRow {
  readonly coefficients: readonly number[];

  /** The largest coefficient before scaling, by which the slope of the row above is this value. */
  readonly scale: number;
}

/**
 * Root candidates in (0, 1) of a polynomial of any degree, to `STATION_RESOLUTION`.
 *
 * From the last derivative that is a line up to the polynomial, the roots of each derivative cut
 * the brackets of the one above. A quadratic has its closed form, and a steeper one a few steps of
 * Newton's method in each bracket.
 *
 * When a top-level stationary value falls inside the floating-point rounding band, exact
 * square-free Sturm isolation over the original coefficients separates zero roots, tangencies
 * and close root pairs without emitting spurious candidates.
 */
export function rootsViewPolynomial(coefficients: readonly number[]): number[] {
  // On (0, 1) every power t^k is strictly positive; finite coefficients of one
  // weak sign (with at least one nonzero) cannot vanish in (0, 1) (NU03).
  let hasPos: boolean = false;
  let hasNeg: boolean = false;
  let allFinite: boolean = true;
  for (let i: number = 0; i < coefficients.length; ++i) {
    const c: number = coefficients[i]!;
    if (c > 0 && c < Infinity) hasPos = true;
    else if (c < 0 && c > -Infinity) hasNeg = true;
    else if (c !== 0) {
      allFinite = false;
      break;
    }
  }
  if (allFinite && (!hasPos || !hasNeg)) return [];
  const rows: IRow[] = [];
  let next: readonly number[] = coefficients;
  for (;;) {
    const scale: number = Math.max(...next.map(Math.abs));
    // Zero or overflowed polynomial coefficients cannot be scaled.
    if (scale > 0 && scale < Infinity) {
      // Admissible positive scale.
    } else break;
    const row: number[] = next.map((v: number): number => v / scale);
    while (row.length > 1 && row[row.length - 1] === 0) row.pop();
    if (row.length <= 1) break;
    rows.push({ coefficients: row, scale });
    if (row.length === 2) break;
    next = row.slice(1).map((v: number, i: number): number => (i + 1) * v);
  }
  let roots: number[] = [];
  for (let order: number = rows.length - 1; order >= 0; --order)
    // Whether a value at a cut is zero decides how many roots there are, so a cut keeps its rounding.
    roots = rootsOf(
      rows[order]!.coefficients,
      rows[order + 1],
      roots,
      order === 0 ? STATION_RESOLUTION : 0,
      order === 0 ? coefficients : undefined,
    );
  return roots;
}

/** The roots of one row between those of its derivative. */
function rootsOf(
  c: readonly number[],
  derivative: IRow | undefined,
  critical: readonly number[],
  resolution: number,
  original: readonly number[] | undefined,
): number[] {
  if (c.length === 2) {
    const root: number = -c[0]! / c[1]!;
    return root > 0 && root < 1 ? [root] : [];
  }
  const cuts: number[] = [0, ...critical, 1];
  const values: number[] = cuts.map((t: number): number => horner(c, t));
  const tolerance: number =
    Math.max(64, 2 * c.length) *
    Number.EPSILON *
    c.reduce((sum: number, v: number): number => sum + Math.abs(v), 0);
  if (
    original !== undefined &&
    critical.some((_, i: number): boolean => Math.abs(values[i + 1]!) <= tolerance)
  ) {
    let degree: number = original.length - 1;
    while (degree >= 0 && original[degree] === 0) --degree;
    if (degree <= 0) return [];
    const exact: IGridRoots = encloseUnitPolynomialRoots(
      original.slice(0, degree + 1).map(toMotionKeyFraction),
      0,
      1,
      MOTION_KEY_ZERO,
      MOTION_KEY_ONE,
    );
    const certified: number[] = [];
    for (const entry of exact.interior) {
      const mid: number =
        entry.start === entry.end ? entry.start : (entry.start + entry.end) * 0.5;
      if (mid > 0 && mid < 1) certified.push(mid);
    }
    return certified;
  }
  const roots: number[] = critical.filter(
    (_, i: number): boolean => Math.abs(values[i + 1]!) <= tolerance,
  );
  const closed: readonly number[] = c.length === 3 ? quadraticRoots(c[2]!, c[1]!, c[0]!) : [];
  for (let i: number = 0; i + 1 < cuts.length; i++) {
    const lo: number = cuts[i]!;
    const hi: number = cuts[i + 1]!;
    if (values[i] === 0 || values[i + 1] === 0 || values[i]! > 0 === values[i + 1]! > 0)
      continue;
    const root: number = closed.find((t: number): boolean => t > lo && t < hi) ??
      bracketedNewton(
        (t: number) => ({
          value: horner(c, t),
          slope: derivative === undefined ? 0 : derivative.scale * horner(derivative.coefficients, t),
          noise: tolerance / 16,
        }),
        lo,
        hi,
        values[i]! < 0,
        resolution,
      );
    if (root > 0 && root < 1) roots.push(root);
  }
  return [...new Set(roots)].sort((a: number, b: number): number => a - b);
}

function horner(c: readonly number[], t: number): number {
  let y: number = 0;
  for (let i: number = c.length - 1; i >= 0; i--) y = y * t + c[i]!;
  return y;
}
