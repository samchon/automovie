import type { IHumanAuditInterval } from "./IHumanAuditInterval";

/** Suspend the kinematic balance check where the solver owns the root. */
export interface IHumanAuditOwnedRange extends IHumanAuditInterval {
  root: boolean;
}
