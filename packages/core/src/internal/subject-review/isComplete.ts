import type { IAutoMovieCurrentSubjectReviewObservation } from "@automovie/interface";

/*
 * Whether the observation's target names its own subject.
 */
export function isComplete(
  observation: IAutoMovieCurrentSubjectReviewObservation,
): boolean {
  return observation.target.subject === observation.subject;
}
