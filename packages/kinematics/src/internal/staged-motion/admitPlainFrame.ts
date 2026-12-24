import type { IAutoMovieFrameReference } from "@automovie/interface";

import type { IReadingReport } from "../staging-reading/IReadingReport";
import type { PlainFrame } from "../staging-reading/PlainFrame";
import type { ReadingPath } from "../staging-reading/ReadingPath";
import { addFinding } from "../staging-reading/addFinding";

/**
 * Test that a frame states each of its numbers. One that depends on a range, a manner or a
 * draw has a value only in the staging that has them, and a written motion has none.
 */
export function admitPlainFrame(report: IReadingReport, segments: ReadingPath, frame: IAutoMovieFrameReference): frame is PlainFrame {
  switch (frame.type) {
    case "offset": {
      if (frame.scatter)
        addFinding(report, {
          kind: "unsupported", segments: [...segments, "scatter"], expected: "A frame without a drawn deviation", reason: "A deviation is drawn for the statement that states it, and a reader of a motion is none.",
          fix: "Leave the deviation out.",
        });
      const plain: readonly boolean[] = [!frame.scatter, ...(["x", "y", "z"] as const).map((axis) => {
        const value = frame.shift?.[axis];
        if (value === undefined || typeof value === "number") return true;
        addFinding(report, {
          kind: "unsupported", segments: [...segments, "shift", axis], expected: "A number", reason: `The shift is stated by a ${value.type}, which a written motion does not have.`,
          fix: "State the number of metres.",
        });
        return false;
      })];
      return admitPlainFrame(report, [...segments, "from"], frame.from) && !plain.includes(false);
    }
    case "between":
      return !frame.members.map(({ frame: one }, member) => admitPlainFrame(report, [...segments, "members", member, "frame"], one)).includes(false);
    case "aimed":
      return ![admitPlainFrame(report, [...segments, "from"], frame.from), admitPlainFrame(report, [...segments, "toward"], frame.toward)].includes(false);
    case "projected":
      return admitPlainFrame(report, [...segments, "from"], frame.from);
    case "held":
    case "base":
      return admitPlainFrame(report, [...segments, "frame"], frame.frame);
    case "body":
    case "mass":
    case "world":
      return true;
  }
}
