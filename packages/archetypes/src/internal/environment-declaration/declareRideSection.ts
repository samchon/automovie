import type { IAutoMovieEnvironmentCarrierSection } from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";
import { RIDE_RAIL } from "./RIDE_RAIL";

/** Two rectangular rails, centred on their gauge with their running faces at track height. */
export function declareRideSection({
  gauge, width, height, segments = RIDE_RAIL.segments, finish = RIDE_RAIL.finish,
}: AutoMovieArchetypeEnvironmentRide.IRail): IAutoMovieEnvironmentCarrierSection {
  const half = width / 2;
  return {
    id: "track",
    outlines: [-gauge / 2, gauge / 2].map((x) => [
      { x: x - half, y: -height },
      { x: x + half, y: -height },
      { x: x + half, y: 0 },
      { x: x - half, y: 0 },
    ]),
    segments,
    finish,
  };
}
