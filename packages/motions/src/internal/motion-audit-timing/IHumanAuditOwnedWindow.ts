import type { IHumanAuditOwnedRange } from "./IHumanAuditOwnedRange";
import type { IHumanAuditOwnedSegment } from "./IHumanAuditOwnedSegment";

/** Solver ownership and the declared segments used for bearing contacts. */
export interface IHumanAuditOwnedWindow extends IHumanAuditOwnedRange {
  segments: readonly IHumanAuditOwnedSegment[];
}
