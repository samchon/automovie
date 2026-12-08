import type { IHumanAuditPartnerCandidate } from "./IHumanAuditPartnerCandidate";
import type { IHumanAuditPartnerPlaced } from "./IHumanAuditPartnerPlaced";

/**
 * People placed for their partner readings, and the pairs that can meet.
 */
export interface IHumanAuditPartners {
  /** Each person, placed. */
  placed: IHumanAuditPartnerPlaced[];

  /** The pairs whose boxes meet at some sample, by first then second index. */
  candidates: IHumanAuditPartnerCandidate[];
}
