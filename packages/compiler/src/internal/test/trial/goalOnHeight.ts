import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGoal } from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_WORLD } from "./TRIAL_WORLD";

/** The wish that a frame is at a height at one moment. All else is open. */
export function goalOnHeight(id: string, at: IAutoMovieInstantReference, frame: IAutoMovieFrameReference, height: number): IAutoMovieStagingGoal {
  return {
    type: "goal", id, location: TRIAL_LOCATION, when: { type: "moment", at },
    aim: {
      type: "frame", in: TRIAL_WORLD, frame,
      hold: {
        x: { type: "open" }, y: { type: "held", value: height }, z: { type: "open" },
        turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
      },
    },
  };
}
