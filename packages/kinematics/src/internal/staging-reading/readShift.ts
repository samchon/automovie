import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieFrameOffset } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { readNumber } from "./readNumber";

/** Read a shift whose lengths may depend on a body. An axis that is not stated stays absent. */
export function readShift(
  reading: IReading,
  entry: IReadingEntry,
  segments: Reading.ReadingPath,
  shift: IAutoMovieFrameOffset.IShift,
): Readonly<Partial<Record<"x" | "y" | "z", number>>> {
  const plain: Partial<Record<"x" | "y" | "z", number>> = {};
  for (const axis of ["x", "y", "z"] as const) {
    const value: IAutoMovieFrameOffset.IShift["x"] = shift[axis];
    if (value !== undefined)
      plain[axis] = readNumber(reading, entry, [...segments, axis], value, {});
  }
  return plain;
}
