import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWalkLegCapsulesSegment } from "./IWalkLegCapsulesSegment";

/**
 * One leg's segments, in thigh, shank, foot, toes order.
 */
export interface IWalkLegCapsulesLeg {
  /**
   * The segments.
   */
  segments: readonly IWalkLegCapsulesSegment[];

  /**
   * The toes joint less the foot joint at rest, metres.
   */
  toes: IAutoMovieVector3;
}
