import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";

import type { ReadBearingFootPlant } from "./ReadBearingFootPlant";

export type BearingFootPlantBearing = (
  side: AutoMovieHumanSide,
  ...args: Parameters<ReadBearingFootPlant>
) => IAutoMovieHumanLimbGoal | undefined;
