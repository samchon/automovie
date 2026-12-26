import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";

/**
 * Root candidates in (0, 1) of a polynomial of any degree, its derivative's
 * roots cutting the bisection brackets.
 *
 * A value within the rounding of its own evaluation, two operations per
 * coefficient, counts as zero at a cut.
 */
export function rootsViewPolynomial(coefficients: readonly number[]): number[] {
  const magnitude: number = Math.max(...coefficients.map(Math.abs));
  if (!(magnitude > 0) || !Number.isFinite(magnitude)) return [];
  const c: number[] = coefficients.map((v: number): number => v / magnitude);
  while (c.length > 1 && c[c.length - 1] === 0) c.pop();
  if (c.length <= 1) return [];
  if (c.length === 2) {
    const root: number = -c[0]! / c[1]!;
    return root > 0 && root < 1 ? [root] : [];
  }
  function value(t: number): number {
    let y: number = 0;
    for (let i: number = c.length - 1; i >= 0; i--) y = y * t + c[i]!;
    return y;
  }
  const cuts: number[] = [
    0,
    ...rootsViewPolynomial(
      c.slice(1).map((v: number, i: number): number => (i + 1) * v),
    ),
    1,
  ];
  const tolerance: number =
    Math.max(64, 2 * c.length) *
    Number.EPSILON *
    c.reduce((sum: number, v: number): number => sum + Math.abs(v), 0);
  const roots: number[] = cuts.filter(
    (t: number): boolean => t > 0 && t < 1 && Math.abs(value(t)) <= tolerance,
  );
  for (let i: number = 0; i + 1 < cuts.length; i++) {
    const lo: number = cuts[i]!;
    const hi: number = cuts[i + 1]!;
    const sign: number = Math.sign(value(lo));
    if (
      sign === 0 ||
      Math.sign(value(hi)) === 0 ||
      sign === Math.sign(value(hi))
    )
      continue;
    const root: number = bracketedBisection(
      (t: number): boolean => Math.sign(value(t)) === sign,
      lo,
      hi,
      (hi - lo) * powBinary64(2, -59.5),
      "middle",
    );
    if (root > 0 && root < 1) roots.push(root);
  }
  return [...new Set(roots)].sort((a: number, b: number): number => a - b);
}
