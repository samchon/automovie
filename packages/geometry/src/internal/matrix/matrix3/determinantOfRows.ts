import { exactMatrix } from "../exactMatrix";
import { needsExactMinor } from "../needsExactMinor";

/**
 * Compute the determinant of a 3x3 matrix from its rows.
 *
 * Expands cofactors along the first row in one fixed order, so every caller,
 * including Cramer's-rule solvers, rounds identically. Refusing a near-zero
 * determinant stays with the caller.
 */
export function determinantOfRows(
  rows: readonly (readonly number[])[],
): number {
  const a: number = rows[0]![0]!, b: number = rows[0]![1]!, c: number = rows[0]![2]!;
  const d: number = rows[1]![0]!, e: number = rows[1]![1]!, f: number = rows[1]![2]!;
  const g: number = rows[2]![0]!, h: number = rows[2]![1]!, i: number = rows[2]![2]!;
  if (
    needsExactMinor(a) || needsExactMinor(b) || needsExactMinor(c) ||
    needsExactMinor(d) || needsExactMinor(e) || needsExactMinor(f) ||
    needsExactMinor(g) || needsExactMinor(h) || needsExactMinor(i)
  ) return exactMatrix([a, b, c, d, e, f, g, h, i], 3, "determinant");
  const ei: number = e * i, fh: number = f * h;
  const di: number = d * i, fg: number = f * g;
  const dh: number = d * h, eg: number = e * g;
  const det: number = a * (ei - fh) - b * (di - fg) + c * (dh - eg);
  // Five rounding steps on a term, plus rounding the sum of magnitudes.
  const permanent: number =
    Math.abs(a) * (Math.abs(ei) + Math.abs(fh)) +
    Math.abs(b) * (Math.abs(di) + Math.abs(fg)) +
    Math.abs(c) * (Math.abs(dh) + Math.abs(eg));
  return Math.abs(det) <= 8 * Number.EPSILON * permanent
    ? exactMatrix([a, b, c, d, e, f, g, h, i], 3, "determinant")
    : det;
}
