import type {
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { readHumanPerformancePerson } from "./readHumanPerformancePerson";

/**
 * The actions a person performs over their placed actions, in placement
 * order: each rides a carrier and takes only its claimed channels.
 * Parameter subject: The person.
 * Returns: The overlays.
 */
export function readHumanPerformanceOverlays(
  self: IHumanPerformanceState,
  subject: string,
): readonly IAutoMovieMotionHumanSegment.IOverlay[] {
  return readHumanPerformancePerson(self, subject).overlays;
}
