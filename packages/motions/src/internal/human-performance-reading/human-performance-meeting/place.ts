import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { preparePlaceDemandedHumanPerformer } from "../preparePlaceDemandedHumanPerformer";
import { readHumanPerformancePerson } from "../readHumanPerformancePerson";
import type { IPartner } from "./IPartner";

/**
 * Place each partner's earlier actions before a mutual act's record is
 * computed, as any read of a person whose part still waits is
 * (`placeDemandedHumanPerformer`), so the record knows the second each
 * partner sets out.
 *
 * Only the actions that reach the reading action's start are placed. A
 * partner whose waiting part starts no earlier is known up to that part,
 * holding its last pose, and plans the act later, reading this role as it is
 * finally placed: placing that part here would also plan the partner's later
 * actions against this role's last placed pose. A partner whose part waits on
 * this one (a cycle) is left where its placed actions end, holding its last
 * pose.
 * Parameter self: The resolving performance.
 * Parameter others: The partners.
 * Parameter until: The reading action's start, film seconds.
 */
export function place(
  self: IHumanPerformanceState,
  others: readonly IPartner[],
  until: number,
): void {
  for (const other of others)
    preparePlaceDemandedHumanPerformer(
      self,
      readHumanPerformancePerson(self, other.subject),
      other.subject,
      (): string => "partner",
    )(until, true);
}
