import type { IAutoMovieHumanLegStations } from "@automovie/interface";

import { HUMAN_LEG_STATIONS_RANGES } from "./HUMAN_LEG_STATIONS_RANGES";

/** A joint's whole range of motion along its flexion channel, radians. */
export function humanLegStationsRange(
  channel: IAutoMovieHumanLegStations.RangeChannel,
): number {
  const [low, high]: readonly [number, number] = HUMAN_LEG_STATIONS_RANGES[channel];
  return ((high - low) * Math.PI) / 180;
}
