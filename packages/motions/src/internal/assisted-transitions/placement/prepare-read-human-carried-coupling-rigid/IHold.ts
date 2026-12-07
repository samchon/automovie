import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Region } from "./Region";

/**
 * A hold: where the bearer describes it, the borne region held there and how
 * far off the described region it lies.
 */
export interface IHold {
  theirs: Region;
  mine: Region;
  offset: IAutoMovieVector3;
}
