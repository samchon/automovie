import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { collectHumanGrips } from "../prop-custody/collectHumanGrips";
import {
  findHumanProp,
} from "../action-placement";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * A prop's spans in the order they begin: the prepared ones, or those placed so
 * far while the schedule is resolved.
 */
export function prepareReadHumanGrips(
  self: Pick<IHumanPerformanceState, "people" | "props" | "index">,
  subject: string,
): () => readonly IAutoMovieMotionHumanPerformanceState.IGrip[] {
  const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, subject);
  return (): readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =>
    state?.grips ?? collectHumanGrips(self, subject, state?.prop);
}
