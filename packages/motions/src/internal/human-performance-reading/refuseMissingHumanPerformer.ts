import { refuseHumanMissing } from "./refuseHumanMissing";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * The refusal of a person the performance declares none under, listing the
 * available performers.
 */
export function refuseMissingHumanPerformer(
  self: IHumanPerformanceState,
  subject: string,
): ReturnType<typeof refuseHumanMissing> {
  return refuseHumanMissing("performer", subject, [
    ...self.people.map(({ performer }): string => performer.subject),
  ]);
}
