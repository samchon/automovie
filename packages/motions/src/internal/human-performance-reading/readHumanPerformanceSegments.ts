import type {
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import { readHumanPerformancePerson } from "./readHumanPerformancePerson";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * A person's placed actions, in order.
 * Parameter subject: The person.
 * Returns: The segments.
 */
export function readHumanPerformanceSegments(
  self: IHumanPerformanceState,
  subject: string,
): readonly IAutoMovieMotionHumanSegment[] {
  return readHumanPerformancePerson(self, subject).segments;
}
