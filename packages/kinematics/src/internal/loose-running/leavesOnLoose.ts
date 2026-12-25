import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameLoose,
} from "@automovie/interface";

/** Every frame on something loose that a frame is made of, itself included. */
export function leavesOnLoose(
  frame: IAutoMovieResolvedFrame,
): readonly IAutoMovieResolvedFrameLoose[] {
  if (frame.type === "loose") return [frame];
  return frame.type === "derived" ? frame.of.flatMap(leavesOnLoose) : [];
}
