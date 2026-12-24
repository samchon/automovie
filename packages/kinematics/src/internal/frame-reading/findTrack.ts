import type { IAutoMovieMotionInterval, IAutoMovieResolvedFrameDerived } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { sameContent } from "./sameContent";

/** Find where a frame of another movement is known over a whole time, by what the frame says. */
export function findTrack(
  tracks: readonly AutoMovieKinematicsFrameReading.ITrack[],
  frame: IAutoMovieResolvedFrameDerived,
  { start, end }: IAutoMovieMotionInterval,
): AutoMovieKinematicsFrameReading.ITrack | undefined {
  return tracks.find((one): boolean => one.interval.start <= start && end <= one.interval.end && sameContent(one.frame, frame));
}
