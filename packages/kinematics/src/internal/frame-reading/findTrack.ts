import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { sameContent } from "./sameContent";

/** Find where a frame that has curves of its own is known over a whole time, by what the frame says. */
export function findTrack(
  tracks: readonly AutoMovieKinematicsFrameReading.ITrack[],
  frame: AutoMovieKinematicsFrameReading.ITrack["frame"],
  { start, end }: IAutoMovieMotionInterval,
): AutoMovieKinematicsFrameReading.ITrack | undefined {
  for (let i: number = 0; i < tracks.length; ++i) {
    const one = tracks[i]!;
    if (
      one.interval.start <= start &&
      end <= one.interval.end &&
      sameContent(one.frame, frame)
    )
      return one;
  }
  return undefined;
}
