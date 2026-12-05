import type { IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { findHumanPersonSlot } from "./findHumanPersonSlot";

/** Read a performer from the cast declared by the current state. */
export function findHumanPerson(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "people">,
  subject: string,
): IAutoMovieMotionHumanSegment.IPerson | undefined {
  return self.people[findHumanPersonSlot(self, subject)];
}
