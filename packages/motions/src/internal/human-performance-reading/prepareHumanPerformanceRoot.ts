import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import { findHumanPerson } from "../action-placement";
import type { HumanReadRefusalAxis } from "./HumanReadRefusalAxis";
import { prepareAvailableHumanPerformanceFrame } from "./prepareAvailableHumanPerformanceFrame";
import { prepareHumanPerformanceFrameRoot } from "./prepareHumanPerformanceFrameRoot";
import { prepareMissingHumanPerformanceRead } from "./prepareMissingHumanPerformanceRead";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * Where a person's placed actions put their root at a film second, for a law
 * that plans from another person's path.
 *
 * While the schedule is being placed the path is known only up to the
 * person's last placed action. A second beyond it is refused when the
 * composition still holds actions of theirs to place, because the answer
 * would change once they are placed; with none left, the person stays where
 * the last action put them. A partner of the reading action's own parallel
 * group is read no later than the instant (`met`) the action recorded when it
 * was placed: the end of the partner's placed actions, where their part still
 * waited.
 */
export function prepareHumanPerformanceRoot(
  self: IHumanPerformanceState,
  subject: string,
  axis: HumanReadRefusalAxis,
  met?: number,
): (t: number) => IAutoMovieMotionHumanActionContext.IRoot {
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(self, subject);
  if (person === undefined) return prepareMissingHumanPerformanceRead(self, subject);
  return prepareHumanPerformanceFrameRoot(prepareAvailableHumanPerformanceFrame(self, person, axis, met));
}
