import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/** List the frames inside a frame that stay where they were at one moment. */
export function heldFrames(
  frame: IAutoMovieResolvedFrame,
  moment: number,
): readonly IAutoMovieResolvedFrame[] {
  if (frame.type !== "derived") return [];
  if (frame.rule.type === "held" && frame.moment === moment) return frame.of;
  return frame.of.flatMap(
    (one: IAutoMovieResolvedFrame): readonly IAutoMovieResolvedFrame[] =>
      heldFrames(one, moment),
  );
}
