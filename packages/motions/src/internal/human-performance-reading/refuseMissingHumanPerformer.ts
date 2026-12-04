import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";
import { refuseHumanMissing } from "../../perform/internal/refuseHumanMissing";

/**
 * The refusal of a person the performance declares none under, listing the
 * available performers.
 */
export function refuseMissingHumanPerformer(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): ReturnType<typeof refuseHumanMissing> {
  return refuseHumanMissing("performer", subject, [
    ...self.people.map(({ performer }): string => performer.subject),
  ]);
}
