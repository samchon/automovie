import { humanCageInterval } from "./humanCageInterval";

// Divide each anatomical span independently. Changing length or fullness
// preserves every downstream index, including the endpoints of each tape.
export function humanCageStations(knots: readonly number[], spans: number): number[] {
  const stations: number[] = [knots[0]!];
  for (let i = 1; i < knots.length; ++i)
    stations.push(...humanCageInterval(knots[i - 1]!, knots[i]!, spans).slice(1));
  return stations;
}
