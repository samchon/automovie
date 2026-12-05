import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import { readHumanPerformancePerson } from "./readHumanPerformancePerson";

/**
 * A person's placed actions, in order.
 * Parameter subject: The person.
 * Returns: The segments.
 */
export function readHumanPerformanceSegments(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): readonly IAutoMovieMotionHumanSegment[] {
  return readHumanPerformancePerson(self, subject).segments;
}
