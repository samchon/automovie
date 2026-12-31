import {
  type AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type { IAutoMovieFrameReference } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainFrame } from "./PlainFrame";
import { addShift } from "./addShift";
import { drawScatter } from "./drawScatter";
import { filledReader } from "./filledReader";
import { orientOffset } from "./orientOffset";
import { readMoment } from "./readMoment";
import { readShared } from "./readShared";
import { readShift } from "./readShift";

/** Write a declared frame with plain numbers. */
export function readFrame(
  reading: IReading,
  entry: IReadingEntry,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  frame: IAutoMovieFrameReference,
): PlainFrame {
  if (frame.shared !== undefined) {
    const { shared, ...source } = frame;
    return readShared(reading, entry, segments, "frame", shared, source, (owner) =>
      readFrame(reading, owner, segments, source),
    ) ?? { type: "world" };
  }
  switch (frame.type) {
    case "offset": {
      const { shift, from, by, ...rest } = frame;
      const plain: PlainFrame = {
        ...rest,
        from: inner("from", from),
        by: orientOffset(
          reading.report,
          segments,
          by,
          filledReader(reading, entry),
        ),
      };
      if (entry.shared !== undefined && frame.scatter !== undefined) {
        const position = shift === undefined
          ? plain.by.position
          : addShift(plain.by.position, readShift(reading, entry, [...segments, "shift"], shift));
        return {
          type: "offset",
          from: plain.from,
          by: AutoMovieGeometryRigidTransform.prepareCompose({ ...plain.by, position })(drawScatter(frame.scatter, entry.address)),
        };
      }
      return shift === undefined
        ? plain
        : {
            ...plain,
            shift: readShift(reading, entry, [...segments, "shift"], shift),
          };
    }
    case "carried":
      return {
        ...frame,
        frame: inner("frame", frame.frame),
        from: inner("from", frame.from),
        to: inner("to", frame.to),
      };
    case "aligned":
      return {
        ...frame,
        place: inner("place", frame.place),
        attitude: inner("attitude", frame.attitude),
      };
    case "between": {
      const read = filledReader(reading, entry);
      return {
        ...frame,
        members: frame.members.map(
          ({ frame: one, weight }, member: number) => ({
            weight: read(weight, [...segments, "members", member, "weight"]),
            frame: readFrame(
              reading,
              entry,
              [...segments, "members", member, "frame"],
              one,
            ),
          }),
        ),
      };
    }
    case "aimed":
      return {
        ...frame,
        from: inner("from", frame.from),
        toward: inner("toward", frame.toward),
      };
    case "projected":
      return { ...frame, from: inner("from", frame.from) };
    case "held":
      return {
        ...frame,
        frame: inner("frame", frame.frame),
        at: readMoment(
          frame.at,
          [...segments, "at"],
          filledReader(reading, entry),
        )!,
      };
    case "delayed":
      return {
        ...frame,
        frame: inner("frame", frame.frame),
        seconds: filledReader(reading, entry)(frame.seconds, [
          ...segments,
          "seconds",
        ]),
      };
    case "base":
    case "body":
    case "mass":
    case "world":
      return frame;
  }

  function inner(field: string, one: IAutoMovieFrameReference): PlainFrame {
    return readFrame(reading, entry, [...segments, field], one);
  }
}
