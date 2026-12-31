import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieFrameReference, IAutoMovieStagingInterval, IAutoMovieStagingRelation } from "@automovie/interface";

import { turnBy } from "./turnBy";

/** A contact of a frame with a site that faces it, with whatever else it states. */
export function meetAt(
  id: string,
  during: IAutoMovieStagingInterval,
  a: IAutoMovieFrameReference,
  site: IAutoMovieFrameReference,
  rest: Partial<Pick<IAutoMovieStagingRelation, "hold" | "begin" | "end" | "lead">> = {},
): IAutoMovieStagingRelation {
  return testInputs.meetAt(turnBy, id, during, a, site, rest);
}
