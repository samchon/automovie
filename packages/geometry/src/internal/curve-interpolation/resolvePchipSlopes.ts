import { resolvePchipEndSlope } from "./resolvePchipEndSlope";

/**
 * Resolve Fritsch–Butland slopes from corresponding positive finite interval
 * widths and finite secants. The result has one more entry than the interval
 * arrays.
 *
 * @reference Fritsch & Butland (1984), "A Method for Constructing Local
 *   Monotone Piecewise Cubic Interpolants", SIAM J. Sci. Stat. Comput.
 *   5(2):300-304
 */
export function resolvePchipSlopes(
  h: readonly number[],
  m: readonly number[],
): number[] {
  if (
    h.length === 0 ||
    h.length !== m.length ||
    h.some((width: number): boolean => !Number.isFinite(width) || width <= 0) ||
    m.some((secant: number): boolean => !Number.isFinite(secant))
  )
    throw new Error("Positive widths and matching secants required");
  if (h.length === 1) return [m[0]!, m[0]!];
  const d: number[] = new Array<number>(h.length + 1).fill(0);
  for (let i: number = 1; i < h.length; i++) {
    if (
      m[i - 1] === 0 ||
      m[i] === 0 ||
      Math.sign(m[i - 1]!) !== Math.sign(m[i]!)
    )
      continue;
    const w1: number = 2 * h[i]! + h[i - 1]!;
    const w2: number = h[i]! + 2 * h[i - 1]!;
    d[i] = (w1 + w2) / (w1 / m[i - 1]! + w2 / m[i]!);
  }
  d[0] = resolvePchipEndSlope(h[0]!, h[1]!, m[0]!, m[1]!);
  d[d.length - 1] = resolvePchipEndSlope(
    h.at(-1)!,
    h.at(-2)!,
    m.at(-1)!,
    m.at(-2)!,
  );
  return d;
}
