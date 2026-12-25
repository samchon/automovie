import type { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";

import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "../leg-solving/IPasses";

type FrameDoubt = AutoMovieGeometryFrameRuleOperations.FrameDoubt;

/** Tell which frame is assumed where the rule of one names no single one. */
export function doubtFrame(
  second: number,
  doubt: FrameDoubt,
): IPasses.IFinding {
  const [reason, fix] = WORDS[doubt];
  return stagingFinding({
    kind: "missing",
    severity: "warning",
    segments: ["law"],
    value: second,
    expected: "A frame whose rule names one place and one attitude",
    reason: `${reason} It is so at ${second} s for the first time.`,
    fix,
  });
}

/** What is assumed, and what the author can state in its place. */
const WORDS: Readonly<
  Record<FrameDoubt, readonly [reason: string, fix: string]>
> = {
  "attitudes-apart": [
    "The attitudes of a frame between others lie so far apart that none is nearest to all, and that of the greatest weight is taken.",
    "Give one of them more weight, or name frames that are turned less against each other.",
  ],
  "no-direction": [
    "A frame is aimed at its own origin, and it keeps the attitude from which it is aimed.",
    "Aim it at another frame, or from another one.",
  ],
  "upright-along-axis": [
    "The axis that stays upright is the aimed one, and the least turn is taken.",
    "State another upright axis.",
  ],
  "upright-along-aim": [
    "A frame is aimed along the direction to which its other axis stays nearest, and the least turn is taken.",
    "State another upright direction.",
  ],
  backwards: [
    "A frame is aimed straight backwards, and it turns about its own upright axis.",
    "State which axis stays upright.",
  ],
  "meets-nothing": [
    "A frame is laid onto a surface along a line that meets none, and it stays where the line starts.",
    "Name a body that lies on the line, or another direction.",
  ],
  "runs-along": [
    "A frame is laid onto a surface along a line that runs along it, and it stays where the line starts.",
    "State a direction toward the surface.",
  ],
  "stands-upright": [
    "A frame is laid onto a surface on which its +Z stands upright, and its +Y gives the direction along it.",
    "Turn the frame from which the line starts.",
  ],
};
