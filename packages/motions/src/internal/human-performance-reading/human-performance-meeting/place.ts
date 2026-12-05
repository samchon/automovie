import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";
import { readHumanPerformancePerson } from "../readHumanPerformancePerson";
import { preparePlaceDemandedHumanPerformer } from "../preparePlaceDemandedHumanPerformer";

import type { IPartner } from "./IPartner";

/**
 * Place each partner's actions before a mutual act's record is computed, as
 * any read of a person whose part still waits is
 * (`placeDemandedHumanPerformer`), so the record knows the second each
 * partner sets out. A partner whose part waits on this one (a cycle) is
 * left where its placed actions end, holding its last pose.
 * Parameter self: The resolving performance.
 * Parameter others: The partners.
 */
export function place(
  self: IAutoMovieMotionHumanPerformanceState,
  others: readonly IPartner[],
): void {
  for (const other of others)
    preparePlaceDemandedHumanPerformer(
      self,
      readHumanPerformancePerson(self, other.subject),
      other.subject,
      (): string => "partner",
    )(Infinity, true);
}
