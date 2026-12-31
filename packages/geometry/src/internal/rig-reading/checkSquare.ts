import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";
import { checkDirection } from "./checkDirection";
import { squareTo } from "./squareTo";

/**
 * Test whether two fields state unit directions that are square to each other.
 *
 * @param segments Path of what has both fields.
 * @param axis The one that stands, whatever the other is.
 * @param side The one that is read square to it.
 */
export function checkSquare(
  report: IReadingReport,
  segments: ReadingPath,
  [along, axis]: INamedDirection,
  [beside, side]: INamedDirection,
): void {
  const straight: boolean = [
    checkDirection(report, [...segments, along], axis),
    checkDirection(report, [...segments, beside], side),
  ].every(Boolean);
  const lean: number = AutoMovieGeometryVector3.dot(axis, side);
  if (!straight || Math.abs(lean) <= UNIT_TOLERANCE) return;
  const at: ReadingPath = [...segments, beside];
  const square: IAutoMovieVector3 | null = squareTo(side, axis);
  addFinding(report, {
    kind: "range",
    segments: at,
    value: lean,
    expected: `A direction square to ${along} within ${UNIT_TOLERANCE}`,
    reason: `The cosine between ${along} and ${beside} is ${lean}.`,
    fix: `Take its part along ${along} away from "${beside}".`,
    ...(square === null ? {} : { remedy: { at, to: square } }),
  });
}

/** A direction with the name of its field. */
type INamedDirection = readonly [field: string, direction: IAutoMovieVector3];
