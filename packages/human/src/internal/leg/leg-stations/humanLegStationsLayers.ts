import type { IAutoMovieHumanLegStations } from "@automovie/interface";

import { HUMAN_LEG_STATIONS_DENSITY_STEP } from "./HUMAN_LEG_STATIONS_DENSITY_STEP";
import { HUMAN_LEG_STATIONS_ROW_TURN } from "./HUMAN_LEG_STATIONS_ROW_TURN";

/**
 * Stations of the layers, by equidistribution of one density.
 *
 * @param input The rings, the bends and the spacing limits.
 * @returns Strictly increasing stations from the ankle ring to the crotch
 *   ring, both included.
 */
export function humanLegStationsLayers(
  input: IAutoMovieHumanLegStations.IInput,
): number[] {
  const bottom: number = input.bottom;
  const top: number = input.top;
  const bends: readonly IAutoMovieHumanLegStations.IBend[] = input.bends;

  // The density is the layers wanted per mm at a station: the larger of the
  // coarsest spacing's, each joint's (its range over the row turn, times the
  // bend's own quintic turning rate) and the doubling under the crotch ring.
  function density(s: number): number {
    let m: number = 1 / input.coarsest;
    for (const b of bends) {
      const x: number = (s - b.at) / b.half;
      if (Math.abs(x) >= 1) continue;
      const y: number = (x + 1) / 2;
      const rate: number = (30 * y * y * (1 - y) * (1 - y)) / (2 * b.half);
      m = Math.max(m, (b.range * rate) / HUMAN_LEG_STATIONS_ROW_TURN);
    }
    return Math.max(m, 1 / (Math.LN2 * (input.first + (top - s))));
  }

  // Simpson's rule for the cumulative density on a fine grid.
  const steps: number = Math.ceil(
    (top - bottom) / HUMAN_LEG_STATIONS_DENSITY_STEP,
  );
  const h: number = (top - bottom) / steps;
  const sums: number[] = [0];
  for (let i: number = 0; i < steps; i++) {
    const a: number = bottom + i * h;
    sums.push(
      sums[i]! +
        ((density(a) + 4 * density(a + h / 2) + density(a + h)) * h) / 6,
    );
  }

  // Equal shares of the total: layer k stands where the cumulative density reaches k / count.
  const count: number = Math.ceil(sums[steps]! - 1e-9);
  const out: number[] = [bottom];
  let i: number = 0;
  for (let k: number = 1; k < count; k++) {
    const goal: number = (sums[steps]! * k) / count;
    while (sums[i + 1]! < goal) i++;
    const f: number = (goal - sums[i]!) / (sums[i + 1]! - sums[i]!);
    out.push(bottom + (i + f) * h);
  }
  out.push(top);
  return out;
}
