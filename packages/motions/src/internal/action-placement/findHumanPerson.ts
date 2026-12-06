import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { findHumanPersonSlot } from "./findHumanPersonSlot";

/** Read a performer from the cast declared by the current state. */
export function findHumanPerson(
  self: Pick<IHumanPerformanceState, "people" | "index">,
  subject: string,
): IAutoMovieMotionHumanSegment.IPerson | undefined {
  return self.people[findHumanPersonSlot(self, subject)];
}
