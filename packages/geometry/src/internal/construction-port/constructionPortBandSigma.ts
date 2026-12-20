/**
 * Read `sigma(s) = s (1 + 3 s) / (1 + 3 s + 6 s^2)` and two derivatives.
 *
 * The denominator has no real root.
 */
export function constructionPortBandSigma(s: number): [number, number, number] {
  const N: number = s + 3 * s * s;
  const N1: number = 1 + 6 * s;
  const D: number = 1 + 3 * s + 6 * s * s;
  const D1: number = 3 + 12 * s;
  const value: number = N / D;
  const first: number = (N1 * D - N * D1) / (D * D);
  const second: number =
    ((6 * D - N * 12) * D - 2 * D1 * (N1 * D - N * D1)) / (D * D * D);
  return [value, first, second];
}
