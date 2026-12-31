import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagingManner,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainFrame } from "./PlainFrame";
import type { PlainStatement } from "./PlainStatement";
import { admitManner } from "./admitManner";
import { findManners } from "./findManners";
import { readNumber } from "./readNumber";

/** Move the place that a statement states by the shift of the manner that bears on it. What states no place stays. */
export function shiftPlace(
  reading: IReading,
  entry: IReadingEntry,
  statement: PlainStatement,
): PlainStatement {
  const placed: boolean = statement.type === "relation" || (statement.type === "goal" &&
    statement.aim.type === "frame")
    || (statement.type === "path" &&
      (statement.course.type === "points" ||
      statement.course.type === "route"));
  if (placed === false) return statement;
  const manners: readonly IReadingEntry[] = findManners(
    reading,
    entry,
    ({ shift }): boolean => shift?.place !== undefined,
  );
  const manner: IReadingEntry | null = admitManner(
    reading,
    entry,
    entry.segments,
    "a shift in place",
    manners,
  );
  if (manner === null) return statement;
  const { x, y, z } = (manner.node as IAutoMovieStagingManner).shift!.place!;
  const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = [...manner.segments, "shift", "place"];
  const position = { x: length("x", x), y: length("y", y), z: length("z", z) };
  const move = (from: PlainFrame): PlainFrame => ({
    type: "offset",
    from,
    by: { position, rotation: AutoMovieGeometryRigReadingOperations.IDENTITY.rotation },
  });
  if (statement.type === "relation")
    return { ...statement, a: move(statement.a) };
  if (statement.type === "goal" && statement.aim.type === "frame")
    return { ...statement, aim: { ...statement.aim, in: move(statement.aim.in) } };
  if (
    statement.type === "path" &&
    (statement.course.type === "points" ||
    statement.course.type === "route")
  )
    return { ...statement, course: { ...statement.course, in: move(statement.course.in) } };
  return statement;

  /** A drawn length differs from one occurrence of the statement to the next, so the statement asks for it. */
  function length(
    axis: string,
    value: IAutoMovieStagingNumber | undefined,
  ): number {
    return value === undefined
      ? 0
      : readNumber(reading, entry, [...segments, axis], value, {});
  }
}
