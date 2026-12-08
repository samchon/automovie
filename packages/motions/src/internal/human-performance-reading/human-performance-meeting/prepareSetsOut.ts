import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { readHumanPerformancePerson } from "../readHumanPerformancePerson";

/**
 * The second a partner sets out for its part of a mutual act while that part
 * waits: where its placed actions end, or later where the part holding its
 * next actions starts (`horizon`), the partner holding its last pose until
 * then.
 * Parameter self: The resolving performance.
 * Parameter of: The partner's subject id.
 * Returns: The reader of film seconds at the reading action's start, read once
 * all the partner's actions are placed.
 */
export function prepareSetsOut(
  self: IHumanPerformanceState,
  of: string,
): (start: number) => number {
  const person: IAutoMovieMotionHumanSegment.IPerson =
    readHumanPerformancePerson(self, of);
  return (start: number): number =>
    person.intended.length > person.segments.length
      ? Math.max(
          person.segments.at(-1)?.end ?? 0,
          self.horizon?.(of) ?? -Infinity,
        )
      : start;
}
