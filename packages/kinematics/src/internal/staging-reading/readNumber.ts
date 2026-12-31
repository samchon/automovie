import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieStagingNumber } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { plainNumber } from "./plainNumber";

/** Read a number into a plain one within its bounds. A fault gives 0 beside its finding. */
export function readNumber(
  reading: IReading,
  entry: IReadingEntry,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  value: IAutoMovieStagingNumber,
  bounds: AutoMovieGeometryRigReadingOperations.INumberBounds,
  drawKey?: (path: AutoMovieGeometryRigReadingOperations.ReadingPath) => string | undefined,
): number {
  const plain: number | null = typeof value === "number"
    ? value
    : plainNumber(reading, entry, segments, value, undefined, drawKey);
  if (plain === null) return 0;
  AutoMovieGeometryRigReadingOperations.checkNumber(reading.report, segments, plain, bounds);
  return plain;
}
