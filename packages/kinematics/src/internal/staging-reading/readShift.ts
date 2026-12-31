import {
  type AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieFrameOffset,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { ReadOperand } from "./ReadOperand";
import { readNumber } from "./readNumber";
import { readVector } from "./readVector";

/** Read a shift whose lengths may depend on a body. An axis that is not stated stays absent. */
export function readShift(
  reading: IReading,
  entry: IReadingEntry,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  shift: IAutoMovieFrameOffset.IShift,
): Readonly<Partial<Record<"x" | "y" | "z", number>>> {
  return readShift.axes(shift, segments, (value, path) => readNumber(reading, entry, path, value, {}));
}

/** Resolve the same displacement in a staging and in a written motion. */
readShift.axes = function axes(
  shift: IAutoMovieFrameOffset.IShift,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  read: ReadOperand,
): Readonly<Partial<IAutoMovieVector3>> {
  const plain: Partial<Record<"x" | "y" | "z", number>> = {};
  for (const axis of ["x", "y", "z"] as const) {
    const value: IAutoMovieFrameOffset.IShift["x"] = shift[axis];
    if (value === undefined) continue;
    const result = read(value, [...segments, axis]);
    if (result !== null) plain[axis] = result;
  }
  if (!shift.along) return plain;
  const direction = readVector(
    shift.along.direction,
    [...segments, "along", "direction"],
    (value, path) => read(value, path) ?? 0,
  );
  const distance = read(shift.along.distance, [...segments, "along", "distance"]);
  return distance === null ? plain : readShift.fold({ ...plain, along: { direction, distance } });
};

/** Fold a direction into the shift before applying symmetry or repeating a path. */
readShift.fold = function fold(
  shift: AutoMovieResolvedNumbers<IAutoMovieFrameOffset.IShift>,
): Readonly<Partial<IAutoMovieVector3>> {
  if (!shift.along) return shift;
  const { x = 0, y = 0, z = 0, along: { direction, distance } } = shift;
  // Scale once so that a displacement equal to the direction's length
  // reproduces its components exactly. Normalize first at extreme scales.
  const length = AutoMovieGeometryVector3.length(direction);
  const scale = distance / length;
  return Math.abs(scale) < Infinity && scale !== 0
    ? AutoMovieGeometryVector3.addScaled({ x, y, z }, direction, scale)
    : AutoMovieGeometryVector3.addScaled({ x, y, z }, AutoMovieGeometryVector3.normalize(direction), distance);
};
