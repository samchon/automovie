import type { SupportTrajectoryWrite } from "./SupportTrajectoryWrite";

/**
 * The flat-foot writers of each key, and of each interval the bearing spans.
 */
export interface ISupportTrajectoryBearings {
  /**
   * Writers for the contacts level at each key, by key index.
   */
  keys: readonly (readonly SupportTrajectoryWrite[])[];

  /**
   * Writers for the level contacts held through each interval, by its first
   * key's index.
   */
  intervals: readonly (readonly SupportTrajectoryWrite[])[];
}
