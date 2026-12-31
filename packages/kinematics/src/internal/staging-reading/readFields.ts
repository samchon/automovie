import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieStagingCycle } from "@automovie/interface";

import type { IMirror } from "./IMirror";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainStatement } from "./PlainStatement";
import { fillHold } from "./fillHold";
import { findMirror } from "./findMirror";
import { foldShifts } from "./foldShifts";
import { mirrorStatement } from "./mirrorStatement";
import { readNumbers } from "./readNumbers";
import { shiftPlace } from "./shiftPlace";

/** Read the numbers of a statement and send it through its symmetries. `null` with the fault in the report. */
export function readFields(
  reading: IReading,
  entry: IReadingEntry,
): PlainStatement | null {
  const { segments, symmetries } = entry;
  const { errors } = reading.report;
  const before: number = errors.length;
  let statement: PlainStatement = fillHold(
    reading,
    foldShifts(readNumbers(reading, entry)),
  );
  const own: readonly (readonly [IAutoMovieStagingCycle.ISymmetry, AutoMovieGeometryRigReadingOperations.ReadingPath])[] =
    (statement.type === "base" || statement.type === "keys") && statement.symmetry !== undefined
      ? [[{ body: statement.body, symmetry: statement.symmetry }, segments]]
      : [];
  for (
    const [symmetry, place] of
    [...own, ...symmetries.map((one) => [one, segments] as const)]
  ) {
    const mirror: IMirror | null = findMirror(reading, place, symmetry);
    if (mirror === null) return null;
    statement = mirrorStatement(reading, mirror, segments, statement, {
      entry,
      symmetry,
    });
  }
  if (own.length > 0) {
    const { symmetry: _applied, ...rest } = statement as Extract<PlainStatement, { readonly type: "base" | "keys" }>;
    statement = rest;
  }
  return errors.length > before ? null : shiftPlace(reading, entry, statement);
}
