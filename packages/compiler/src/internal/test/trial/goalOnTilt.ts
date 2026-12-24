import type { IAutoMovieFrameReference, IAutoMovieStagingGoal, IAutoMovieVector3 } from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_WORLD } from "./TRIAL_WORLD";

/** The wish that an axis of a frame leans from the vertical by an angle within bounds. */
export function goalOnTilt(
  id: string,
  when: IAutoMovieStagingGoal["when"],
  frame: IAutoMovieFrameReference,
  axis: IAutoMovieVector3,
  within: { readonly least: number; readonly most: number },
  rank?: number,
): IAutoMovieStagingGoal {
  return {
    type: "goal", id, location: TRIAL_LOCATION, when, ...(rank === undefined ? {} : { rank }),
    aim: { type: "measure", measure: { type: "angle", a: TRIAL_WORLD, axisA: { x: 0, y: 1, z: 0 }, b: frame, axisB: axis }, within },
  };
}
