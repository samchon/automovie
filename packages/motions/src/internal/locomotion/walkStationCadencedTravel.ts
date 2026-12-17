import { WALK_STATION_TICK } from "./WALK_STATION_TICK";

/**
 * The ratio of its way a walker has gone at a second, from its ratio at each
 * tick.
 */
export function walkStationCadencedTravel(
  ratios: readonly number[],
): (
  t: number,
) => number {
  return (t: number): number => {
    const entry: number = Math.max(0, t / WALK_STATION_TICK);
    const i: number = Math.floor(entry);
    if (i >= ratios.length - 1) return 1;
    return ratios[i]! + (ratios[i + 1]! - ratios[i]!) * (entry - i);
  };
}
