import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * A frame and every frame inside it that is read at the same second, the inner ones first.
 * What lies inside a frame that stays from another moment is read there and left out.
 */
export function liveParts(
  frame: IAutoMovieResolvedFrame,
): readonly IAutoMovieResolvedFrame[] {
  if (frame.type !== "derived" || frame.rule.type === "held") return [frame];
  return [...frame.of.flatMap(liveParts), frame];
}
