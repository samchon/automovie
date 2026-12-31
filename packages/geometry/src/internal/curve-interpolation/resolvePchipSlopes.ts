import { resolvePchipEndSlope } from "./resolvePchipEndSlope";
import { resolvePchipInteriorSlope } from "./resolvePchipInteriorSlope";

/**
 * Resolve Fritsch–Butland slopes from corresponding positive finite interval
 * widths and finite secants. The result has one more entry than the interval
 * arrays.
 *
 * @param h The interval widths.
 * @param m The interval secants.
 * @param output Array that receives the slopes. A fresh one by default.
 * @param start Slope that replaces the end rule at the first station.
 * @param end Slope that replaces the end rule at the last station.
 * @returns The slope at each station.
 */
export function resolvePchipSlopes(
  h: readonly number[],
  m: readonly number[],
  output?: number[],
  start?: number,
  end?: number,
): number[] {
  const count: number = h.length;
  if (!count || count !== m.length)
    throw new Error("Positive widths and matching secants required");
  let previous: number = h[0]!;
  if (previous <= 0) throw new Error("Positive widths and matching secants required");
  let left: number = m[0]!;
  const d: number[] = output ?? new Array<number>(count + 1);
  if (count === 1) {
    d[0] = start ?? left;
    d[1] = end ?? left;
    return d;
  }
  // Read each width and secant once and carry it to the next station.
  for (let i: number = 1; i < count; ++i) {
    const width: number = h[i]!;
    if (width <= 0) throw new Error("Positive widths and matching secants required");
    const right: number = m[i]!;
    if (i === 1) d[0] = start ?? resolvePchipEndSlope(previous, width, left, right);
    d[i] = resolvePchipInteriorSlope(previous, width, left, right);
    if (i === count - 1)
      d[count] = end ?? resolvePchipEndSlope(width, previous, right, left);
    previous = width;
    left = right;
  }
  return d;
}
