import type { ILoftSolidReading } from "./ILoftSolidReading";

/**
 * Interpolate from the first corner, unwrapping both seams of a closed loft.
 *
 * A tip lies at every share round the loft at once. It counts for the station alone, as in
 * `standOnLoft`, so the share beside it is that of the line which runs into it.
 */
export function readLoftChart(
  places: Float64Array,
  period: number,
  { vertices, shares }: Pick<ILoftSolidReading, "vertices" | "shares">,
): [number, number] {
  const last = places.length / 2 - 1;
  const from = places[2 * vertices[0]]!;
  let base: number | undefined;
  let station = 0;
  let share = 0;
  let round = 0;
  let tipped = false;
  for (let i = 0; i < 3; ++i) {
    const vertex = vertices[i]!;
    const step = places[2 * vertex]! - from;
    station += shares[i]! * (from + step - (period ? period * Math.round(step / period) : 0));
    if (period === 0 && (vertex === 0 || vertex === last)) {
      tipped = true;
      continue;
    }
    base ??= places[2 * vertex + 1]!;
    const turn = places[2 * vertex + 1]! - base;
    share += shares[i]! * (base + turn - Math.round(turn));
    round += shares[i]!;
  }
  return [station, !tipped ? share : round > 0 ? share / round : 0];
}
