import type { IAutoMovieFrameReference, IAutoMovieStagingInterval, IAutoMovieStagingRelation } from "@automovie/interface";

import { facingInto } from "./facingInto";

/** A contact of a frame with a site that faces it, with whatever else it states. */
export function meetAt(
  id: string,
  during: IAutoMovieStagingInterval,
  a: IAutoMovieFrameReference,
  site: IAutoMovieFrameReference,
  rest: Partial<Pick<IAutoMovieStagingRelation, "hold" | "begin" | "end" | "lead">> = {},
): IAutoMovieStagingRelation {
  return { type: "relation", id, during, a, b: facingInto(site), meet: "frames", ...rest };
}
