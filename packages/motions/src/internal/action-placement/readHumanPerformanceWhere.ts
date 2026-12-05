import type { IAutoMovieIntent, IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionHumanRefusal, IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { countPlacedHumanActionOccurrences } from "./countPlacedHumanActionOccurrences";
import { findHumanPerson } from "./findHumanPerson";

/** Number the next occurrence across both primary and riding placements. */
export function readHumanPerformanceWhere(
  self: IAutoMovieMotionHumanPerformanceState,
  intent: IAutoMovieIntent,
): IAutoMovieMotionHumanRefusal.IWhere {
  const id: string = intent.anchor ?? intent.capability;
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(self, intent.subject);
  const instance: number =
    1 +
    (person === undefined
      ? 0
      : countPlacedHumanActionOccurrences(self, person, id));
  return {
    performer: intent.subject,
    act: intent.capability,
    instance,
  };
}
