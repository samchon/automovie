import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { IFrameNames } from "./IFrameNames";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { bodyLayout } from "./bodyLayout";
import { findMoment } from "./findMoment";
import { findStatements } from "./findStatements";

/** What the names in the frames of one statement mean. */
export function entryFrameNames(
  reading: IReading,
  reader: IReadingEntry,
): IFrameNames {
  return {
    address: reader.address,
    fixed: (reading.frames ??= fixedNames()),
    bodies: reading.bodies,
    layoutOf: (body: number) => bodyLayout(reading, body),
    momentOf: (moment, segments: AutoMovieGeometryRigReadingOperations.ReadingPath) =>
      findMoment(reading, reader, moment, segments),
    statementsOf: (ids: readonly string[], segments: AutoMovieGeometryRigReadingOperations.ReadingPath) =>
      ids.flatMap((id: string, index: number): readonly number[] =>
        findStatements(reading, reader, [...segments, index], id),
      ),
  };
}

/** A reading owns the index. Only successful names without a surface point are shared. */
function fixedNames(): NonNullable<IFrameNames["fixed"]> {
  type Bodies = Map<string, Map<string | undefined, IAutoMovieResolvedFrame>>;
  const direct: Bodies = new Map();
  const selected: Partial<Record<"ground" | "patch", Bodies>> = {};
  return (body, frame, read, surface) => {
    const bodies = surface === undefined ? direct : (selected[surface] ??= new Map());
    let names = bodies.get(body);
    const known = names?.get(frame);
    if (known) return known;
    const found = read();
    if (found !== null) {
      if (!names) bodies.set(body, (names = new Map()));
      names.set(frame, found);
    }
    return found;
  };
}
