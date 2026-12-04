import type { ITimingReader } from "../../quadruped-placement/QuadrupedRideClock";

import type { IStride } from "./IStride";

/** One decided stride together with its prepared clock. */
export interface IPreparedStride extends IStride {
  timing: ITimingReader;
}
