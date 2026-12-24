import type {
  IAutoMovieCoordinateReference,
  IAutoMovieFrameReference,
} from "@automovie/interface";

import type { IReadingReport } from "../staging-reading/IReadingReport";
import type { PlainFrame } from "../staging-reading/PlainFrame";
import type { ReadingPath } from "../staging-reading/ReadingPath";
import { addFinding } from "../staging-reading/addFinding";

/**
 * Give a frame plain numbers, and leave out what has a value only in a staging: a drawn
 * deviation, a shift by a manner, and the base alone. A written motion has none of them, so
 * the frame is taken without, and that is told.
 *
 * @param rangeOf Gives the least and the greatest value of a coordinate, or `null` where it
 *   has none, which it tells.
 */
export function settleFrame(
  report: IReadingReport,
  segments: ReadingPath,
  frame: IAutoMovieFrameReference,
  rangeOf: RangeOf,
): PlainFrame {
  switch (frame.type) {
    case "offset": {
      const { scatter, shift, ...rest } = frame;
      if (scatter)
        addFinding(report, {
          kind: "unsupported", segments: [...segments, "scatter"], expected: "A frame without a drawn deviation",
          reason: "A deviation is drawn for the statement that states it, and a reader of a motion is none. The frame is read without it.",
          fix: "Leave the deviation out.",
        });
      const from: PlainFrame = settleFrame(
        report,
        [...segments, "from"],
        frame.from,
        rangeOf,
      );
      return shift
        ? {
            ...rest,
            from,
            shift: settleShift(report, [...segments, "shift"], shift, rangeOf),
          }
        : { ...rest, from };
    }
    case "between":
      return {
        ...frame,
        members: frame.members.map((one, member) => ({
          ...one,
          frame: settleFrame(
            report,
            [...segments, "members", member, "frame"],
            one.frame,
            rangeOf,
          ),
        })),
      };
    case "aimed":
      return {
        ...frame,
        from: settleFrame(report, [...segments, "from"], frame.from, rangeOf),
        toward: settleFrame(
          report,
          [...segments, "toward"],
          frame.toward,
          rangeOf,
        ),
      };
    case "projected":
      return {
        ...frame,
        from: settleFrame(report, [...segments, "from"], frame.from, rangeOf),
      };
    case "held":
    case "delayed":
      return {
        ...frame,
        frame: settleFrame(report, [...segments, "frame"], frame.frame, rangeOf),
      };
    case "base":
      addFinding(report, {
        kind: "unsupported",
        segments,
        expected: "A frame of the finished motion",
        reason: "A frame asks where the base alone would put a body, and a motion does not keep its bases. It is read where the motion has it.",
        fix: "Ask a staging for it, or name the frame itself.",
      });
      return settleFrame(report, [...segments, "frame"], frame.frame, rangeOf);
    case "body":
    case "mass":
    case "world":
      return frame;
  }
}

type RangeOf = (
  coordinate: IAutoMovieCoordinateReference,
  segments: ReadingPath,
) => readonly [least: number, most: number] | null;

/** Take the axes of a shift that have a number: a plain one, or a place in the range of a coordinate. */
function settleShift(
  report: IReadingReport, segments: ReadingPath, shift: NonNullable<Extract<IAutoMovieFrameReference, { readonly type: "offset" }>["shift"]>, rangeOf: RangeOf,
): { readonly x?: number; readonly y?: number; readonly z?: number } {
  return Object.fromEntries(
    (["x", "y", "z"] as const).flatMap(
      (axis): readonly (readonly [string, number])[] => {
        const value = shift[axis];
        if (value === undefined) return [];
        if (typeof value === "number") return [[axis, value]];
        if (value.type === "range") {
          const range = rangeOf(value.coordinate, [
            ...segments,
            axis,
            "coordinate",
          ]);
          return range
            ? [[axis, range[0] + value.share * (range[1] - range[0])]]
            : [];
        }
        addFinding(report, {
          kind: "unsupported",
          segments: [...segments, axis],
          expected: "A number",
          reason: `The shift is stated by a ${value.type}, which a written motion does not have. The frame is read without it.`,
          fix: "State the number of metres.",
        });
        return [];
      },
    ),
  );
}
