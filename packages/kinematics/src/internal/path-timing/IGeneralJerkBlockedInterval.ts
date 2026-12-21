import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";

/** One unreachable open duration interval `(left, right)` in Step 1 synchronization. */
export interface IGeneralJerkBlockedInterval {
  readonly left: number;
  readonly right: number;
  readonly profile: IGeneralJerkProfile;
}
