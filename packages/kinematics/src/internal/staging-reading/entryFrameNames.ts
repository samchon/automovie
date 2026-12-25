import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IFrameNames } from "./IFrameNames";
import type { IMomentReader } from "./IMomentReader";
import type { IReading } from "./IReading";
import { bodyLayout } from "./bodyLayout";
import { findMoment } from "./findMoment";
import { findStatements } from "./findStatements";

/** What the names in the frames of one statement mean. */
export function entryFrameNames(
  reading: IReading,
  reader: IMomentReader,
): IFrameNames {
  return {
    address: reader.address,
    bodies: reading.bodies,
    layoutOf: (body: number) => bodyLayout(reading, body),
    momentOf: (moment, segments: Reading.ReadingPath) =>
      findMoment(reading, reader, moment, segments),
    statementsOf: (ids: readonly string[], segments: Reading.ReadingPath) =>
      ids.flatMap((id: string, index: number): readonly number[] =>
        findStatements(reading, reader, [...segments, index], id),
      ),
  };
}
