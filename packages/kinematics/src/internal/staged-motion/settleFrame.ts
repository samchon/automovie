import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieRigidTransform,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { PlainFrame } from "../staging-reading/PlainFrame";
import type { ReadOperand } from "../staging-reading/ReadOperand";
import { orientOffset } from "../staging-reading/orientOffset";
import { readMoment } from "../staging-reading/readMoment";
import type { SettledRange } from "./settledReader";
import { settledReader } from "./settledReader";

/**
 * Give a frame plain numbers, and leave out what has a value only in a staging: a drawn
 * deviation, a number that a manner decides, and the base alone. A written motion has none of
 * them, so the frame is taken without, and that is told.
 *
 * @param rangeOf Gives the least and the greatest value of a coordinate, or `null` where it
 *   has none, which it tells.
 */
export function settleFrame(
  report: Reading.IReadingReport,
  segments: Reading.ReadingPath,
  frame: IAutoMovieFrameReference,
  rangeOf: SettledRange,
): PlainFrame {
  const read: ReadOperand = settledReader(report, rangeOf);
  return settle(frame, segments);

  function settle(
    one: IAutoMovieFrameReference,
    place: Reading.ReadingPath,
  ): PlainFrame {
    switch (one.type) {
      case "offset": {
        const { scatter, shift, ...rest } = one;
        if (scatter)
          Reading.addFinding(report, {
            kind: "unsupported", segments: [...place, "scatter"], expected: "A frame without a drawn deviation",
            reason: "A deviation is drawn for the statement that states it, and a reader of a motion is none. The frame is read without it.",
            fix: "Leave the deviation out.",
          });
        const from: PlainFrame = settle(one.from, [...place, "from"]);
        const by: IAutoMovieRigidTransform = orientOffset(
          report,
          place,
          one.by,
          read,
        );
        return shift
          ? { ...rest, from, by, shift: settleShift(shift, [...place, "shift"]) }
          : { ...rest, from, by };
      }
      case "carried":
        return {
          ...one,
          frame: settle(one.frame, [...place, "frame"]),
          from: settle(one.from, [...place, "from"]),
          to: settle(one.to, [...place, "to"]),
        };
      case "aligned":
        return {
          ...one,
          place: settle(one.place, [...place, "place"]),
          attitude: settle(one.attitude, [...place, "attitude"]),
        };
      case "between":
        return {
          ...one,
          members: one.members.map(({ weight, frame: inner }, member) => ({
            weight: filled(weight, [...place, "members", member, "weight"]),
            frame: settle(inner, [...place, "members", member, "frame"]),
          })),
        };
      case "aimed":
        return {
          ...one,
          from: settle(one.from, [...place, "from"]),
          toward: settle(one.toward, [...place, "toward"]),
        };
      case "projected":
        return { ...one, from: settle(one.from, [...place, "from"]) };
      case "held":
        return {
          ...one,
          at: readMoment(one.at, [...place, "at"], filled)!,
          frame: settle(one.frame, [...place, "frame"]),
        };
      case "delayed":
        return {
          ...one,
          frame: settle(one.frame, [...place, "frame"]),
          seconds: filled(one.seconds, [...place, "seconds"]),
        };
      case "base":
        Reading.addFinding(report, {
          kind: "unsupported",
          segments: place,
          expected: "A frame of the finished motion",
          reason: "A frame asks where the base alone would put a body, and a motion does not keep its bases. It is read where the motion has it.",
          fix: "Ask a staging for it, or name the frame itself.",
        });
        return settle(one.frame, [...place, "frame"]);
      case "body":
      case "mass":
      case "world":
        return one;
    }
  }

  /** What has no number here is 0 beside its finding. */
  function filled(
    value: IAutoMovieStagingNumber,
    place: Reading.ReadingPath,
  ): number {
    return read(value, place) ?? 0;
  }

  /** Take the axes of a shift that have a number. */
  function settleShift(
    shift: NonNullable<Extract<IAutoMovieFrameReference, { readonly type: "offset" }>["shift"]>,
    place: Reading.ReadingPath,
  ): { readonly x?: number; readonly y?: number; readonly z?: number } {
    return Object.fromEntries(
      (["x", "y", "z"] as const).flatMap(
        (axis): readonly (readonly [string, number])[] => {
          const value = shift[axis];
          if (value === undefined) return [];
          const settled: number | null = read(value, [...place, axis]);
          return settled === null ? [] : [[axis, settled]];
        },
      ),
    );
  }
}
