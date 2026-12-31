import type { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import { refuseFrame } from "./refuseFrame";

/** Give a frame that a rule placed, and tell which place or attitude is assumed where the rule names no single one. */
export function tellRuled(
  { value, doubt }: AutoMovieGeometryFrameRuleOperations.IRuledFrame,
): IAutoMovieStagingResult<AutoMovieGeometryFrameRuleOperations.IFramePlace> {
  if (doubt === null) return { success: true, value };
  const { errors } = refuseFrame("missing", null, ...WORDS[doubt]);
  return {
    success: true,
    value,
    warnings: errors.map((error) => ({ ...error, severity: "warning" })),
  };
}

/** What each doubt lacks, what is assumed for it, and what settles it. */
const WORDS: Readonly<
  Record<AutoMovieGeometryFrameRuleOperations.FrameDoubt, readonly [expected: string, reason: string, fix: string]>
> = {
  "attitudes-apart": [
    "Weights and attitudes with one nearest rotation",
    "The attitudes of a frame between others lie so far apart that no single rotation is nearest to all of them, and that of the frame with the greatest weight is taken.",
    "Give one of them more weight, or name frames that are turned less against each other.",
  ],
  "no-direction": [
    "A target away from the origin of the frame",
    "A frame is aimed at a point that lies at its own origin, so it has no direction, and it keeps the attitude from which it is aimed.",
    "Aim it at another frame, or from another one.",
  ],
  "upright-along-axis": [
    "An upright axis beside the aimed one",
    "The axis that stays upright is the aimed one, so it settles no turn, and the least turn is taken.",
    "State another axis.",
  ],
  "upright-along-aim": [
    "An upright direction beside the aim",
    "A frame is aimed along the direction to which its other axis stays nearest, so every turn about the aim is as good, and the least one is taken.",
    "State another direction.",
  ],
  backwards: [
    "A target that does not lie straight behind the axis",
    "A frame is aimed straight backwards, where every turn by 180 degrees is as short as any other, and it turns about its own upright axis.",
    "State which axis stays upright.",
  ],
  "meets-nothing": [
    "A surface on the way of the line",
    "A frame is laid onto a surface along a line, and the line meets none, so the frame stays where the line starts.",
    "Name a body that lies on the line, or another direction.",
  ],
  "runs-along": [
    "A line that comes down onto the surface",
    "A frame is laid onto a surface along a line that runs along it, so its place there is not settled, and it stays where the line starts.",
    "State a direction toward the surface.",
  ],
  "stands-upright": [
    "A frame whose +Z does not stand on the surface",
    "A frame is laid onto a surface on which its +Z stands upright, so it has no direction along it, and its +Y gives one.",
    "Turn the frame from which the line starts.",
  ],
};
