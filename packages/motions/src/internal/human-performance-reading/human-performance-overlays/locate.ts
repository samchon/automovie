import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";

/**
 * Locate a refusal by the overlay's placement order among actions of its id.
 */
export function locate(
  person: IAutoMovieMotionHumanSegment.IPerson,
  overlay: IAutoMovieMotionHumanSegment.IOverlay,
  error: IAutoMovieMotionError,
): IAutoMovieMotionError {
  return toHumanMotionError({
    ...error,
    performer: person.performer.subject,
    act: overlay.name,
    instance:
      1 +
      [...person.segments, ...person.overlays].filter(
        (entry: IAutoMovieMotionHumanSegment): boolean =>
          entry.id === overlay.id && entry.entry < overlay.entry,
      ).length,
  }, error.location?.filmTime, overlay.context.entry.posture.root, error.severity);
}
