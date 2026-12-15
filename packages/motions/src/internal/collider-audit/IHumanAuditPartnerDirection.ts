import type { IHumanAuditPartnerPlaced } from "./IHumanAuditPartnerPlaced";
import type { IHumanAuditPartnerRecord } from "./IHumanAuditPartnerRecord";
import type { IEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import type { IReading } from "./auto-movie-motion-human-audit-tangle-margin/IReading";

/**
 * One direction of the reading, the first person's probes in the second's
 * segments, with each directed pair's record by its index once read.
 */
export interface IHumanAuditPartnerDirection {
  from: IHumanAuditPartnerPlaced;
  to: IHumanAuditPartnerPlaced;
  /** Both travel tables in one common frame, indexed by retained sample. */
  relative?: { from: Float64Array[]; to: Float64Array[] };
  read: (
    from: IEnteringFrame,
    to: IEnteringFrame,
    due?: (index: number) => boolean,
  ) => IReading[];
  records: (IHumanAuditPartnerRecord | undefined)[];
  isDue: (index: number) => boolean;
}
