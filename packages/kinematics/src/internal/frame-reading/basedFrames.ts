import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";

/**
 * List the frames that some frames read at their own second and that have curves of their own: those of
 * another movement and those on a loose part.
 *
 * One that is read at another second is left out, because what it is made of is read there.
 */
export function basedFrames(
  frames: readonly IAutoMovieResolvedFrame[],
): readonly ITracked[] {
  return frames.flatMap((frame): readonly ITracked[] => {
    if (frame.type === "loose") return [frame];
    if (
      frame.type !== "derived" ||
      frame.rule.type === "held" ||
      frame.rule.type === "delayed"
    )
      return [];
    return frame.rule.type === "base" ? [frame] : basedFrames(frame.of);
  });
}

type ITracked = AutoMovieKinematicsFrameReading.ITrack["frame"];
