import type { IAutoMovieStagingNumber } from "@automovie/interface";

import type { INumberBounds } from "./INumberBounds";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { ReadingPath } from "./ReadingPath";
import { checkNumber } from "./checkNumber";
import { plainNumber } from "./plainNumber";

/** Read a number into a plain one within its bounds. A fault gives 0 beside its finding. */
export function readNumber(
  reading: IReading,
  entry: IReadingEntry,
  segments: ReadingPath,
  value: IAutoMovieStagingNumber,
  bounds: INumberBounds,
): number {
  const plain: number | null = typeof value === "number"
    ? value
    : plainNumber(reading, entry, segments, value);
  if (plain === null) return 0;
  checkNumber(reading.report, segments, plain, bounds);
  return plain;
}
