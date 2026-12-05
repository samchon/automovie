import type { IAutoMovieMotionHumanAquaticCrew } from "@automovie/interface";

import type { Links } from "./Links";

/** One station's samples from the shared articulated pose. */
export type StationRead = (
  links: Links,
) => IAutoMovieMotionHumanAquaticCrew.IStationFrame;
