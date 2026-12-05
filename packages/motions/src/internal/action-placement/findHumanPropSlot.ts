import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";
import { getHumanPerformanceIndex } from "./getHumanPerformanceIndex";

/** The declaration-order slot of a prop, or -1 when absent. */
export function findHumanPropSlot(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "props">,
  subject: string,
): number {
  const indexed: IHumanPerformanceIndex | undefined =
    getHumanPerformanceIndex(self);
  return indexed === undefined
    ? self.props.findIndex(
        ({ prop }: IAutoMovieMotionHumanPerformanceState.IPropState): boolean =>
          prop.subject === subject,
      )
    : (indexed.props.get(subject) ?? -1);
}
