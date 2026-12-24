import type { IAutoMovieRigCoordinate } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { findRigCoordinates } from "./findRigCoordinates";

/**
 * Find the one coordinate that a name means, where a share does not serve.
 *
 * @returns Its number, or `null` with the fault in the report.
 */
export function findRigCoordinate(
  layout: IRigLayout,
  report: IReadingReport,
  segments: ReadingPath,
  coordinate: IAutoMovieRigCoordinate,
): number | null {
  if (
    coordinate.axis === undefined &&
    layout.names.coordinates.get(coordinate.of)?.kind === "share"
  ) {
    addFinding(report, {
      kind: "unsupported",
      segments,
      value: coordinate.of,
      expected: "A single coordinate",
      reason: `"${coordinate.of}" is divided among several joints and has no value of its own.`,
      fix: "Name the joint that is meant.",
    });
    return null;
  }
  return findRigCoordinates(layout, report, segments, coordinate)?.[0] ?? null;
}
