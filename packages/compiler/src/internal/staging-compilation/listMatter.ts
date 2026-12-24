import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameLoose,
} from "@automovie/interface";

/**
 * List the frames on loose parts from which a frame is read in the played
 * movement. Those of a frame that a base has belong to another movement.
 */
export function listMatter(
  frame: IAutoMovieResolvedFrame,
): readonly IAutoMovieResolvedFrameLoose[] {
  if (frame.type === "loose") return [frame];
  return frame.type === "derived" && frame.rule.type !== "base"
    ? frame.of.flatMap(listMatter)
    : [];
}
