import type { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";
import type { IAutoMovieEnvironmentCarrierSection } from "@automovie/interface";

import { RIDE_RAIL } from "./RIDE_RAIL";

/** Two rectangular rails, centred on their gauge with their running faces at track height. */
export function declareRideSection({
  gauge, width, height, segments = RIDE_RAIL.segments, finish = RIDE_RAIL.finish,
}: AutoMovieEnvironmentTrack.IRail): IAutoMovieEnvironmentCarrierSection.IPaired {
  return {
    id: "track",
    pair: { gauge, width, height },
    segments,
    finish,
  };
}
