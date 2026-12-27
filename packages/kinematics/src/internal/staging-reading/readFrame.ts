import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieFrameReference } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainFrame } from "./PlainFrame";
import { orientOffset } from "./orientOffset";
import { readMoment } from "./readMoment";
import { readShift } from "./readShift";
import { readSum } from "./readSum";

/** Write a declared frame with plain numbers. */
export function readFrame(
  reading: IReading,
  entry: IReadingEntry,
  segments: Reading.ReadingPath,
  frame: IAutoMovieFrameReference,
): PlainFrame {
  switch (frame.type) {
    case "offset": {
      const { shift, from, by, ...rest } = frame;
      const plain: PlainFrame = {
        ...rest,
        from: inner("from", from),
        by: orientOffset(reading.report, segments, by),
      };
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
    case "between":
      return {
        ...frame,
        members: frame.members.map(
          ({ frame: one, weight }, member: number) => ({
            weight: readSum(weight),
            frame: readFrame(
              reading,
              entry,
              [...segments, "members", member, "frame"],
              one,
            ),
          }),
        ),
      };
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
        at: readMoment(frame.at),
      };
    case "delayed":
      return { ...frame, frame: inner("frame", frame.frame) };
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
