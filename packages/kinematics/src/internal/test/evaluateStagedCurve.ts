import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Components of a curve at a second, or their first or second rate. */
export function evaluateStagedCurve(curve: IAutoMovieStagedCurve | null | undefined, second: number, order: 0 | 1 | 2 = 0): readonly number[] {
  if (!curve) return [Number.NaN];
  let piece = 0;
  while (piece + 2 < curve.times.length && (curve.times[piece + 1] ?? Infinity) <= second) piece += 1;
  const u: number = second - (curve.times[piece] ?? 0);
  return Array.from({ length: curve.width }, (_, component) => {
    const first: number = 4 * (curve.width * piece + component);
    const [k0 = 0, k1 = 0, k2 = 0, k3 = 0] = curve.coefficients.subarray(first, first + 4);
    if (order === 0) return k0 + u * (k1 + u * (k2 + u * k3));
    return order === 1 ? k1 + u * (2 * k2 + 3 * u * k3) : 2 * k2 + 6 * u * k3;
  });
}
