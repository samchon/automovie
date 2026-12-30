import type { ILoftSolidReading } from "./ILoftSolidReading";

/** Interpolate from the first corner, unwrapping both seams of a closed loft. */
export function readLoftChart(
  places: Float64Array,
  period: number,
  { vertices, shares }: Pick<ILoftSolidReading, "vertices" | "shares">,
): [number, number] {
  const from = places[2 * vertices[0]]!;
  const base = places[2 * vertices[0] + 1]!;
  let station = 0;
  let share = 0;
  for (let i = 0; i < 3; ++i) {
    const step = places[2 * vertices[i]!]! - from;
    const turn = places[2 * vertices[i]! + 1]! - base;
    station += shares[i]! * (from + step - (period ? period * Math.round(step / period) : 0));
    share += shares[i]! * (base + turn - Math.round(turn));
  }
  return [station, share];
}
