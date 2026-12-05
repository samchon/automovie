import type { ITrafficChange as IPrepareMotionTrafficDriveTrafficChange } from "./ITrafficChange";

export interface ITrafficKey {
  readonly time: number;
  readonly lane: number;
  readonly distance: number;
  readonly speed: number;
  readonly gap: number;
  readonly gapRate: number;
  readonly change?: IPrepareMotionTrafficDriveTrafficChange;
}
