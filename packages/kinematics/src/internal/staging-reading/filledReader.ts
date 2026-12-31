import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieStagingNumber } from "@automovie/interface";

import type { IDrawOrigin } from "./IDrawOrigin";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { ReadOperand } from "./ReadOperand";
import { operandReader } from "./operandReader";

/** The reader of `operandReader` for text that is written out whole: a fault gives 0 beside its finding. */
export function filledReader(
  reading: IReading,
  entry: IReadingEntry,
): (...asked: Parameters<ReadOperand>) => number {
  const read: ReadOperand = operandReader(reading, entry);
  return (
    value: IAutoMovieStagingNumber,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    origin?: IDrawOrigin,
  ): number => read(value, segments, origin) ?? 0;
}
