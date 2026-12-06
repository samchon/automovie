import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { findHumanPropSlot } from "./findHumanPropSlot";

/** Read a prop from the props declared by the current state. */
export function findHumanProp(
  self: Pick<IHumanPerformanceState, "props" | "index">,
  subject: string,
): IAutoMovieMotionHumanPerformanceState.IPropState | undefined {
  return self.props[findHumanPropSlot(self, subject)];
}
