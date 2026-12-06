import type {
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import { readHumanPerformancePerson } from "./readHumanPerformancePerson";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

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
