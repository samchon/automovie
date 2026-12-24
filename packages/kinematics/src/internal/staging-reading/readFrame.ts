import type {
  IAutoMovieFrameReference,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainFrame } from "./PlainFrame";
import type { ReadingPath } from "./ReadingPath";
import { readNumber } from "./readNumber";

/** Write a declared frame with plain numbers. */
export function readFrame(
  reading: IReading,
  entry: IReadingEntry,
  segments: ReadingPath,
  frame: IAutoMovieFrameReference,
): PlainFrame {
  switch (frame.type) {
    case "offset": {
      const { shift, from, ...rest } = frame;
      const plain: PlainFrame = { ...rest, from: inner("from", from) };
      return shift === undefined
        ? plain
        : {
            ...plain,
            shift: {
              ...length("x", shift.x),
              ...length("y", shift.y),
              ...length("z", shift.z),
            },
          };
    }
    case "between":
      return {
        ...frame,
        members: frame.members.map(
          ({ frame: one, weight }, member: number) => ({
            weight,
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

  function length(
    axis: "x" | "y" | "z",
    value: IAutoMovieStagingNumber | undefined,
  ): { readonly [Axis in "x" | "y" | "z"]?: number } {
    return value === undefined
      ? {}
      : {
          [axis]: readNumber(
            reading,
            entry,
            [...segments, "shift", axis],
            value,
            {},
          ),
        };
  }
}
