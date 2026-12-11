import type { QuadrupedRideClockTimingReader } from "../quadruped-placement/QuadrupedRideClockTimingReader";
import type { IQuadrupedStridePlanStride } from "./IQuadrupedStridePlanStride";

/** One decided stride together with its prepared clock. */
export interface IQuadrupedStridePlanPreparedStride extends IQuadrupedStridePlanStride {
  timing: QuadrupedRideClockTimingReader;
}
