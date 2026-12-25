import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/** A frame and every frame inside it, the inner ones first. */
export function frameParts(
  frame: IAutoMovieResolvedFrame,
): readonly IAutoMovieResolvedFrame[] {
  return frame.type === "derived"
    ? [...frame.of.flatMap(frameParts), frame]
    : [frame];
}
