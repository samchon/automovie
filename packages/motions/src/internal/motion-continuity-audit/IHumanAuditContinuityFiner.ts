import type { IHumanAuditJointPoints } from "./IHumanAuditJointPoints";

export interface IHumanAuditContinuityFiner {
  /**
   * The instants, film seconds.
   */
  times: readonly number[];

  /**
   * The joint centres at each.
   */
  frames: readonly IHumanAuditJointPoints[];
}
