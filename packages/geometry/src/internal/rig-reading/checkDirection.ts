import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";

/**
 * Test whether a stated direction has the length 1. An absent one passes.
 *
 * @param mends Whether the direction stands in a field of its own, so that it can be read with the length 1.
 */
export function checkDirection(
  report: IReadingReport,
  segments: ReadingPath,
  direction: IAutoMovieVector3 | undefined,
  mends: boolean = true,
): boolean {
  if (direction === undefined) return true;
  const length: number = AutoMovieGeometryVector3.length(direction);
  if (Math.abs(length - 1) <= UNIT_TOLERANCE) return true;
  addFinding(report, {
    kind: "range",
    segments,
    value: [direction.x, direction.y, direction.z],
    expected: `A direction of length 1 within ${UNIT_TOLERANCE}`,
    reason: `${segments[segments.length - 1]} has the length ${length}.`,
    fix: "Divide the direction by its length.",
    ...(mends && length > 0 ? { remedy: { at: segments, to: AutoMovieGeometryVector3.scale(direction, 1 / length) } } : {}),
  });
  return false;
}
