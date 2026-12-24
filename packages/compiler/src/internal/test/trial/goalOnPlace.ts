import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_WORLD } from "./TRIAL_WORLD";

/** The wish that a frame is at a place in the world at one moment. Its attitude is open. */
export function goalOnPlace(id: string, at: IAutoMovieInstantReference, frame: IAutoMovieFrameReference, place: IAutoMovieVector3, rank?: number): IAutoMovieStagingGoal {
  return {
    type: "goal", id, location: TRIAL_LOCATION, when: { type: "moment", at }, ...(rank === undefined ? {} : { rank }),
    aim: {
      type: "frame", in: TRIAL_WORLD, frame,
      hold: {
        x: { type: "held", value: place.x }, y: { type: "held", value: place.y }, z: { type: "held", value: place.z },
        turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
      },
    },
  };
}
