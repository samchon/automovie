import { bracketedNewton } from "../numeric-search/bracketedSearch/bracketedNewton";
import { quadraticRoots } from "../polynomial-roots/quadraticRoots";
import { STATION_RESOLUTION } from "./STATION_RESOLUTION";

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
 * A value within the rounding of its own evaluation, two operations per
 * coefficient, counts as zero at a cut.
 */
export function rootsViewPolynomial(coefficients: readonly number[]): number[] {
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
    roots = rootsOf(rows[order]!.coefficients, rows[order + 1], roots, order === 0 ? STATION_RESOLUTION : 0);
  return roots;
}

/** The roots of one row between those of its derivative. */
function rootsOf(
  c: readonly number[],
  derivative: IRow | undefined,
  critical: readonly number[],
  resolution: number,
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
