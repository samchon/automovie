import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { refuseHumanMissing } from "./refuseHumanMissing";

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
