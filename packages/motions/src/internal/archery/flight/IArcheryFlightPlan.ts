import type { IAutoMovieMotionEntityPlan } from "@automovie/interface";

import type { IArcheryFlightHit } from "./IArcheryFlightHit";

/** An arrow entity plan carrying its closed-form flight and impact record. */
export interface IArcheryFlightPlan<
  Link extends string,
> extends IAutoMovieMotionEntityPlan<Link> {
  /** Earliest target or ground impact record, or null when the arrow flies clear. */
  readonly hit: IArcheryFlightHit | null;
}
