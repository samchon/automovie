import type { IEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import type { IReading } from "./auto-movie-motion-human-audit-tangle-margin/IReading";
import type { IHumanAuditPartnerPlaced } from "./IHumanAuditPartnerPlaced";
import type { IHumanAuditPartnerRecord } from "./IHumanAuditPartnerRecord";

/**
 * One direction of the reading, the first person's probes in the second's
 * segments, with each directed pair's record by its index once read.
 */
export interface IHumanAuditPartnerDirection {
  from: IHumanAuditPartnerPlaced;
  to: IHumanAuditPartnerPlaced;
  read: (
    from: IEnteringFrame,
    to: IEnteringFrame,
    due?: (index: number) => boolean,
  ) => IReading[];
  records: (IHumanAuditPartnerRecord | undefined)[];
}
