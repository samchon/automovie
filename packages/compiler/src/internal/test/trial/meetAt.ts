import type { IAutoMovieFrameReference, IAutoMovieStagingInterval, IAutoMovieStagingRelation } from "@automovie/interface";

import { facingInto } from "./facingInto";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";

/** A contact of a frame with a site that faces it, with whatever else it states. */
export function meetAt(
  id: string,
  during: IAutoMovieStagingInterval,
  a: IAutoMovieFrameReference,
  site: IAutoMovieFrameReference,
  rest: Partial<Pick<IAutoMovieStagingRelation, "hold" | "begin" | "end" | "lead">> = {},
): IAutoMovieStagingRelation {
  return { type: "relation", id, location: TRIAL_LOCATION, during, a, b: facingInto(site), meet: "frames", ...rest };
}
