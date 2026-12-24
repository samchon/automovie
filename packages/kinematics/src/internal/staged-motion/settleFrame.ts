import type { IAutoMovieFrameReference } from "@automovie/interface";

import type { IReadingReport } from "../staging-reading/IReadingReport";
import type { PlainFrame } from "../staging-reading/PlainFrame";
import type { ReadingPath } from "../staging-reading/ReadingPath";
import { addFinding } from "../staging-reading/addFinding";

/**
 * Leave out of a frame what has a value only in a staging: a drawn deviation, and a shift
 * that depends on a range or a manner. A written motion has none of them, so the frame is
 * taken without, and that is told.
 */
export function settleFrame(report: IReadingReport, segments: ReadingPath, frame: IAutoMovieFrameReference): PlainFrame {
  switch (frame.type) {
    case "offset": {
      const { scatter, shift, ...rest } = frame;
      if (scatter)
        addFinding(report, {
          kind: "unsupported", segments: [...segments, "scatter"], expected: "A frame without a drawn deviation",
          reason: "A deviation is drawn for the statement that states it, and a reader of a motion is none. The frame is read without it.",
          fix: "Leave the deviation out.",
        });
      const from: PlainFrame = settleFrame(report, [...segments, "from"], frame.from);
      return shift ? { ...rest, from, shift: settleShift(report, [...segments, "shift"], shift) } : { ...rest, from };
    }
    case "between":
      return { ...frame, members: frame.members.map((one, member) => ({ ...one, frame: settleFrame(report, [...segments, "members", member, "frame"], one.frame) })) };
    case "aimed":
      return { ...frame, from: settleFrame(report, [...segments, "from"], frame.from), toward: settleFrame(report, [...segments, "toward"], frame.toward) };
    case "projected":
      return { ...frame, from: settleFrame(report, [...segments, "from"], frame.from) };
    case "held":
      return { ...frame, frame: settleFrame(report, [...segments, "frame"], frame.frame) };
    case "base":
    case "body":
    case "mass":
    case "world":
      return frame;
  }
}

/** Take the axes of a shift that are plain numbers. */
function settleShift(
  report: IReadingReport, segments: ReadingPath, shift: NonNullable<Extract<IAutoMovieFrameReference, { readonly type: "offset" }>["shift"]>,
): { readonly x?: number; readonly y?: number; readonly z?: number } {
  return Object.fromEntries((["x", "y", "z"] as const).flatMap((axis): readonly (readonly [string, number])[] => {
    const value = shift[axis];
    if (value === undefined) return [];
    if (typeof value === "number") return [[axis, value]];
    addFinding(report, {
      kind: "unsupported", segments: [...segments, axis], expected: "A number",
      reason: `The shift is stated by a ${value.type}, which a written motion does not have. The frame is read without it.`, fix: "State the number of metres.",
    });
    return [];
  }));
}
