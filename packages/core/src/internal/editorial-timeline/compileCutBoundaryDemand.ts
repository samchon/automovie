import type {
  IAutoMovieSequence,
  IAutoMovieSequenceEntry,
  IAutoMovieShot,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import type { ICutBoundaryDemand } from "./ICutBoundaryDemand";
import type { PropContinuityRequirement } from "./PropContinuityRequirement";

/**
 * Validate one requirement and bind the two source times and clip lists it asks
 * to sample.
 */
export function compileCutBoundaryDemand(
  sequence: IAutoMovieSequence,
  requirement: PropContinuityRequirement,
  path: string,
  shotById: (id: string) => IAutoMovieShot,
  out: IAutoMovieViolationCollector,
): ICutBoundaryDemand | undefined {
  const { entry, component, tolerance }: PropContinuityRequirement =
    requirement;
  if (entry < 1 || entry >= sequence.shots.length)
    out.push(
      "range",
      `${path}.entry`,
      "incoming entry must be an integer indexing a play after the first",
      entry,
    );
  out.range(
    `${path}.tolerance`,
    tolerance,
    0,
    component === "rotation" ? Math.PI : Infinity,
    "prop continuity tolerance",
  );
  if (out.items.length > 0) return undefined;

  const before: IAutoMovieSequenceEntry = sequence.shots[entry - 1]!;
  const after: IAutoMovieSequenceEntry = sequence.shots[entry]!;
  if (after.transition !== null) {
    out.push(
      "type",
      `${path}.entry`,
      "prop continuity requires a hard cut into the addressed entry",
      entry,
    );
    return undefined;
  }
  const beforeShot: IAutoMovieShot = shotById(before.shot);
  const afterShot: IAutoMovieShot = shotById(after.shot);
  if (beforeShot.scene !== afterShot.scene) {
    out.push(
      "type",
      `${path}.entry`,
      "prop continuity requires both shots to reference the same staged scene",
      entry,
    );
    return undefined;
  }

  return {
    outgoing: beforeShot.objectMotions,
    end:
      before.exactSourceEnd ??
      (before.trim === null
        ? beforeShot.duration
        : before.trim.start + before.trim.duration),
    incoming: afterShot.objectMotions,
    start: after.trim?.start ?? 0,
  };
}
