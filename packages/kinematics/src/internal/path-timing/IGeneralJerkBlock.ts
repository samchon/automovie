import type { IGeneralJerkBlockedInterval } from "./IGeneralJerkBlockedInterval";
import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";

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
