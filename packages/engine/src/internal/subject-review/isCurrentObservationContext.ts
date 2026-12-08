import type {
  IAutoMovieCurrentSubjectReviewObservation,
  IAutoMovieSubjectReviewCurrentContext,
} from "@automovie/interface";

/*
 * Whether an observation was captured in exactly the current revision, compile,
 * plan and runtime.
 */
export function isCurrentObservationContext(
  observation: IAutoMovieCurrentSubjectReviewObservation,
  current: IAutoMovieSubjectReviewCurrentContext,
): boolean {
  return (
    observation.revision === current.revision &&
    observation.compileFingerprint === current.compileFingerprint &&
    observation.planIdentity === current.planIdentity &&
    observation.captureRuntimeIdentity === current.captureRuntimeIdentity
  );
}
