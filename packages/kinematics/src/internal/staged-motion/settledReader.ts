import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieCoordinateReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { ReadOperand } from "../staging-reading/ReadOperand";
import { evaluateSum } from "../staging-reading/evaluateSum";

/**
 * Read the numbers that have a value in a written motion: a plain one, a sum of such or a place in
 * the range of a coordinate. Any other one belongs to a staging, and that is told.
 *
 * @param rangeOf Gives the least and the greatest value of a coordinate, or `null` where it has
 *   none, which it tells. Absent, a place in a range has no value either.
 */
export function settledReader(
  report: Reading.IReadingReport,
  rangeOf?: SettledRange,
): ReadOperand {
  return read;

  function read(
    value: IAutoMovieStagingNumber,
    segments: Reading.ReadingPath,
  ): number | null {
    if (typeof value === "number") return value;
    if (value.type === "sum")
      return evaluateSum(
        value as IAutoMovieNumberSum<IAutoMovieStagingNumber>,
        read,
        segments,
      );
    if (value.type === "range" && rangeOf !== undefined) {
      const range = rangeOf(value.coordinate, [...segments, "coordinate"]);
      if (range === null) return null;
      const share: number | null = read(
        value.share as IAutoMovieStagingNumber,
        [...segments, "share"],
      );
      return share === null ? null : range[0] + share * (range[1] - range[0]);
    }
    Reading.addFinding(report, {
      kind: "unsupported",
      segments,
      expected: "A number",
      reason: `"${segments[segments.length - 1]}" is stated by a ${value.type}, which a written motion does not have. It is read without it.`,
      fix: "State the number itself.",
    });
    return null;
  }
}

/** Gives the least and the greatest value of a coordinate. */
export type SettledRange = (
  coordinate: IAutoMovieCoordinateReference,
  segments: Reading.ReadingPath,
) => readonly [least: number, most: number] | null;
