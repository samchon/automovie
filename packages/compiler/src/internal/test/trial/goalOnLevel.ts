import type { IAutoMovieFrameReference, IAutoMovieStagingGoal, IAutoMovieStagingInterval } from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_WORLD } from "./TRIAL_WORLD";

/** The demand that +Y of a frame stays upright. Its place and its turn about the vertical are open. */
export function goalOnLevel(id: string, when: IAutoMovieStagingInterval, frame: IAutoMovieFrameReference): IAutoMovieStagingGoal {
  return {
    type: "goal", id, location: TRIAL_LOCATION, rank: 100, when,
    aim: {
      type: "frame", in: TRIAL_WORLD, frame,
      hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" }, turnY: { type: "open" } },
    },
  };
}
