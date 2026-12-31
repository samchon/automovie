import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

import { clampNumber } from "./clampNumber";
import { listRemedies } from "./listRemedies";

/** List what can be done about a fault of a staging: first the nearest number, then what holds the fault. */
export function listStagingRemedies(
  text: object,
  finding: AutoMovieGeometryRigReadingOperations.IReadingFinding,
): readonly AutoMovieGeometryRigReadingOperations.IReadingRemedy[] {
  return [clampNumber(text, finding) ?? [], listRemedies(text, finding.segments)].flat();
}
