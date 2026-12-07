import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { findHumanProp } from "../../action-placement/index";
import { refuseHumanMissing } from "../../human-performance-reading/refuseHumanMissing";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/**
 * A declared prop's state; a subject the performance declares no prop under is
 * refused where it is read.
 */
export function prepareDeclared(
  self: IHumanPerformanceState,
  subject: string,
): () => IAutoMovieMotionHumanPerformanceState.IPropState {
  const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, subject);
  return (): IAutoMovieMotionHumanPerformanceState.IPropState => {
    if (state === undefined)
      throw refuseHumanMissing("prop", subject, [
        ...self.props.map(({ prop }): string => prop.subject),
      ]);
    return state;
  };
}
