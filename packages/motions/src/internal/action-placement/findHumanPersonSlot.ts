import type { IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";
import { getHumanPerformanceIndex } from "./getHumanPerformanceIndex";

/** The declaration-order slot of a performer, or -1 when absent. */
export function findHumanPersonSlot(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "people">,
  subject: string,
): number {
  const indexed: IHumanPerformanceIndex | undefined =
    getHumanPerformanceIndex(self);
  return indexed === undefined
    ? self.people.findIndex(
        ({ performer }: IAutoMovieMotionHumanSegment.IPerson): boolean =>
          performer.subject === subject,
      )
    : (indexed.people.get(subject) ?? -1);
}
