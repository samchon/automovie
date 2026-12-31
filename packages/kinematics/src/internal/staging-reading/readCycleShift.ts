import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieStagingCycle,
} from "@automovie/interface";

import type { ICycleShift } from "./ICycleShift";
import type { IReading } from "./IReading";
import type { IReadingCycle } from "./IReadingCycle";
import { addShift } from "./addShift";
import { entryFrameNames } from "./entryFrameNames";
import { powerTransform } from "./powerTransform";
import { readFrame } from "./readFrame";
import { readShift } from "./readShift";
import { resolveFrame } from "./resolveFrame";
import { splitFrame } from "./splitFrame";

/**
 * Read the step of a cycle once for all its passes and members, because it hangs on the cycle alone.
 *
 * @returns `null` where it states none, runs once or has a fault, which is told.
 */
export function readCycleShift(
  reading: IReading,
  cycle: IReadingCycle,
): ICycleShift | null {
  return cycle.shift === undefined
    ? (cycle.shift = read(reading, cycle))
    : cycle.shift;
}

function read(
  reading: IReading,
  { entry, passes }: IReadingCycle,
): ICycleShift | null {
  const { shift } = entry.node as IAutoMovieStagingCycle;
  if (shift === undefined) return null;
  const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = [...entry.segments, "shift"];
  const held: IAutoMovieResolvedFrame | null = resolveFrame(
    entryFrameNames(reading, entry),
    reading.report,
    [...segments, "in"],
    readFrame(reading, entry, [...segments, "in"], shift.in),
  );
  if (
    AutoMovieGeometryRigReadingOperations.checkRotation(reading.report, [...segments, "by", "rotation"], shift.by.rotation) === false ||
    held === null ||
    passes.length < 2
  )
    return null;
  const by: IAutoMovieRigidTransform = shift.shift === undefined
    ? shift.by
    : {
        ...shift.by,
        position: addShift(
          shift.by.position,
          readShift(reading, entry, [...segments, "shift"], shift.shift),
        ),
      };
  const { root, offset } = splitFrame(held);
  const steps: Map<number, ReturnType<typeof AutoMovieGeometryRigidTransform.prepareCompose>> = new Map();
  return {
    root,
    move: (pass, own) => {
      let step: ReturnType<typeof AutoMovieGeometryRigidTransform.prepareCompose> | undefined = steps.get(
        pass,
      );
      if (step === undefined) {
        const there: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(offset)(
          powerTransform(by, pass),
        );
        step = AutoMovieGeometryRigidTransform.prepareCompose(AutoMovieGeometryRigidTransform.prepareCompose(there)(AutoMovieGeometryRigidTransform.inverse(offset)));
        steps.set(pass, step);
      }
      return step(own);
    },
  };
}
