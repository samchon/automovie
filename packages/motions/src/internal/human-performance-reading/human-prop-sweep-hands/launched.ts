import type { IAutoMovieMotionPropLaunch } from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/**
 * Whether any action launches a prop.
 */
export function launched(
  self: IHumanPerformanceState,
  subject: string,
): boolean {
  for (const person of self.people)
    for (const segment of [...person.segments, ...person.overlays])
      if (
        segment.motion.launches.some(
          (l: IAutoMovieMotionPropLaunch): boolean => l.prop === subject,
        )
      )
        return true;
  return false;
}
