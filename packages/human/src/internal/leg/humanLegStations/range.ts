import type { IAutoMovieHumanLegStations } from "@automovie/interface";

import { RANGES } from "./RANGES";

export function range(
  channel: IAutoMovieHumanLegStations.RangeChannel,
): number {
  const [low, high]: readonly [number, number] = RANGES[channel];
  return ((high - low) * Math.PI) / 180;
}
