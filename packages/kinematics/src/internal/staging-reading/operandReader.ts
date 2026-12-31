import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieNumberSum,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { IDrawOrigin } from "./IDrawOrigin";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { ReadOperand } from "./ReadOperand";
import { evaluateSum } from "./evaluateSum";
import { ownMomentKey } from "./ownMomentKey";
import { plainNumber } from "./plainNumber";
import { readWritten } from "./readWritten";

/**
 * Read the numbers that stand inside a moment, a frame or a rotation of one statement.
 *
 * Several readers ask for the same moment, so what a number depends on is worked out once. The
 * order of the moments is told before any manner is known, so there only what is written out has a
 * value and all else has none, without a finding.
 */
export function operandReader(
  reading: IReading,
  entry: IReadingEntry,
): ReadOperand {
  return reading.textual === true ? readWritten : read;

  function read(
    value: IAutoMovieStagingNumber,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    origin?: IDrawOrigin,
  ): number | null {
    if (typeof value === "number") return value;
    reading.operands ??= new Map();
    const operands: Map<string, number> = reading.operands;
    const key: string = ownMomentKey(entry.address, segments.join("."));
    const known: number | undefined = operands.get(key);
    if (known !== undefined) return known;
    const plain: number | null = value.type === "sum"
      ? evaluateSum(
          value as IAutoMovieNumberSum<IAutoMovieStagingNumber>,
          (operand, place): number | null => read(operand, place, origin),
          segments,
        )
      : plainNumber(reading, entry, segments, value, origin);
    if (plain !== null) operands.set(key, plain);
    return plain;
  }
}
