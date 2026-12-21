import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";

/** One unreachable open duration interval `(left, right)` in Step 1 synchronization. */
export interface IGeneralJerkBlockedInterval {
  readonly left: number;
  readonly right: number;
  readonly profile: IGeneralJerkProfile;
}

/**
 * Step 1 feasible duration domain for a single DOF: `[minimum, +inf)` minus up
 * to two open blocked intervals.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/block.hpp:15-57 (MIT).
 */
export interface IGeneralJerkBlock {
  readonly minimum: number;
  readonly profile: IGeneralJerkProfile;
  readonly blockedA?: IGeneralJerkBlockedInterval;
  readonly blockedB?: IGeneralJerkBlockedInterval;
}
