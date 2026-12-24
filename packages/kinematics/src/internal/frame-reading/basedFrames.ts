import type { IAutoMovieResolvedFrame, IAutoMovieResolvedFrameDerived } from "@automovie/interface";

/**
 * List the frames of another movement that some frames read at their own second.
 *
 * One that stays from another moment is left out, because what it is made of is read there.
 */
export function basedFrames(frames: readonly IAutoMovieResolvedFrame[]): readonly IAutoMovieResolvedFrameDerived[] {
  return frames.flatMap((frame): readonly IAutoMovieResolvedFrameDerived[] => {
    if (frame.type !== "derived" || frame.rule.type === "held") return [];
    return frame.rule.type === "base" ? [frame] : basedFrames(frame.of);
  });
}
