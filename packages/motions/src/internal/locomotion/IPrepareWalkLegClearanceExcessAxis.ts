import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWalkLegCapsulesSegment } from "./IWalkLegCapsulesSegment";

/**
 * A segment's capsule axis as posed, with the segment's place in its leg.
 */
export interface IPrepareWalkLegClearanceExcessAxis {
  segment: IWalkLegCapsulesSegment;
  place: number;
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;
}
