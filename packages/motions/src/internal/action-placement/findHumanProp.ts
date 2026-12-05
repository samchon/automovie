import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { findHumanPropSlot } from "./findHumanPropSlot";

/** Read a prop from the props declared by the current state. */
export function findHumanProp(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "props">,
  subject: string,
): IAutoMovieMotionHumanPerformanceState.IPropState | undefined {
  return self.props[findHumanPropSlot(self, subject)];
}
