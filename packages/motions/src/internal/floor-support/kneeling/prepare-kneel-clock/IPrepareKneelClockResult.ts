import type { IPrepareKneelClock } from "./IPrepareKneelClock";

export interface IPrepareKneelClockResult<T extends IPrepareKneelClock> {
  phase: T;
  index: number;
  u: number;
  linear: number;
}
