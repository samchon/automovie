import type { IQuadrupedRideClockTimingReader } from "../quadruped-placement/IQuadrupedRideClockTimingReader";

import type { IQuadrupedStridePlanStride } from "./IQuadrupedStridePlanStride";

/** One decided stride together with its prepared clock. */
export interface IQuadrupedStridePlanPreparedStride extends IQuadrupedStridePlanStride {
  timing: IQuadrupedRideClockTimingReader;
}
