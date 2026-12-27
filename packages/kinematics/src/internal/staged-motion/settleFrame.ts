import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieCoordinateReference,
  IAutoMovieFrameReference,
  IAutoMovieNumberSum,
  IAutoMovieRigidTransform,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { PlainFrame } from "../staging-reading/PlainFrame";
import { evaluateSum } from "../staging-reading/evaluateSum";
import { orientOffset } from "../staging-reading/orientOffset";
import { readMoment } from "../staging-reading/readMoment";
import { readSum } from "../staging-reading/readSum";

/**
 * Give a frame plain numbers, and leave out what has a value only in a staging: a drawn
 * deviation, a shift by a manner, and the base alone. A written motion has none of them, so
 * the frame is taken without, and that is told.
 *
 * @param rangeOf Gives the least and the greatest value of a coordinate, or `null` where it
 *   has none, which it tells.
 */
export function settleFrame(
  report: Reading.IReadingReport,
  segments: Reading.ReadingPath,
  frame: IAutoMovieFrameReference,
  rangeOf: RangeOf,
): PlainFrame {
  switch (frame.type) {
    case "offset": {
      const { scatter, shift, ...rest } = frame;
      if (scatter)
        Reading.addFinding(report, {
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
      const by: IAutoMovieRigidTransform = orientOffset(
        report,
        segments,
        frame.by,
      );
      return shift
        ? {
            ...rest,
            from,
            by,
            shift: settleShift(report, [...segments, "shift"], shift, rangeOf),
          }
        : { ...rest, from, by };
    }
    case "carried":
      return {
        ...frame,
        frame: settleFrame(
          report,
          [...segments, "frame"],
          frame.frame,
          rangeOf,
        ),
        from: settleFrame(
          report,
          [...segments, "from"],
          frame.from,
          rangeOf,
        ),
        to: settleFrame(report, [...segments, "to"], frame.to, rangeOf),
      };
    case "aligned":
      return {
        ...frame,
        place: settleFrame(
          report,
          [...segments, "place"],
          frame.place,
          rangeOf,
        ),
        attitude: settleFrame(
          report,
          [...segments, "attitude"],
          frame.attitude,
          rangeOf,
        ),
      };
    case "between":
      return {
        ...frame,
        members: frame.members.map((one, member) => ({
          weight: readSum(one.weight),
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
      return {
        ...frame,
        at: readMoment(frame.at),
        frame: settleFrame(report, [...segments, "frame"], frame.frame, rangeOf),
      };
    case "delayed":
      return {
        ...frame,
        frame: settleFrame(report, [...segments, "frame"], frame.frame, rangeOf),
      };
    case "base":
      Reading.addFinding(report, {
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
  segments: Reading.ReadingPath,
) => readonly [least: number, most: number] | null;

/** Take the axes of a shift that have a number: a plain one, a sum or a place in the range of a coordinate. */
function settleShift(
  report: Reading.IReadingReport, segments: Reading.ReadingPath, shift: NonNullable<Extract<IAutoMovieFrameReference, { readonly type: "offset" }>["shift"]>, rangeOf: RangeOf,
): { readonly x?: number; readonly y?: number; readonly z?: number } {
  const settleNumber = (
    value: IAutoMovieStagingNumber,
    path: Reading.ReadingPath,
  ): number | null => {
    if (typeof value === "number") return value;
    if (value.type === "sum")
      return evaluateSum(
        value as IAutoMovieNumberSum<IAutoMovieStagingNumber>,
        settleNumber,
        path,
      );
    if (value.type === "range") {
      const range = rangeOf(value.coordinate, [...path, "coordinate"]);
      if (range === null) return null;
      const share: number | null = settleNumber(
        value.share as IAutoMovieStagingNumber,
        [...path, "share"],
      );
      return share === null ? null : range[0] + share * (range[1] - range[0]);
    }
    Reading.addFinding(report, {
      kind: "unsupported",
      segments: path,
      expected: "A number",
      reason: `The shift is stated by a ${value.type}, which a written motion does not have. The frame is read without it.`,
      fix: "State the number of metres.",
    });
    return null;
  };
  return Object.fromEntries(
    (["x", "y", "z"] as const).flatMap(
      (axis): readonly (readonly [string, number])[] => {
        const value = shift[axis];
        if (value === undefined) return [];
        const settled: number | null = settleNumber(value, [...segments, axis]);
        return settled === null ? [] : [[axis, settled]];
      },
    ),
  );
}
