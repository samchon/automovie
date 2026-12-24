import type { IAutoMovieRig, IAutoMovieStagingBody } from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_WORLD } from "./TRIAL_WORLD";

/** A body of a staging where its root begins, in the world unless `start` names a frame. */
export function placeBody(
  id: string,
  rig: IAutoMovieRig,
  start: Partial<NonNullable<IAutoMovieStagingBody["start"]>> = {},
  fixed: boolean = false,
): IAutoMovieStagingBody {
  return { id, location: TRIAL_LOCATION, rig, start: { in: TRIAL_WORLD, place: TRIAL_ORIGIN, ...start }, ...(fixed ? { fixed } : {}) };
}
