import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { curveKnots } from "../least-work/curveKnots";
import { basedFrames } from "./basedFrames";
import { sameContent } from "./sameContent";

/** List the seconds at which the frames with curves of their own that some frames are made of are not smooth. */
export function trackKnots(
  tracks: readonly AutoMovieKinematicsFrameReading.ITrack[],
  frames: readonly IAutoMovieResolvedFrame[],
): readonly number[] {
  const based: readonly AutoMovieKinematicsFrameReading.ITrack["frame"][] = basedFrames(
    frames,
  );
  return tracks
    .filter(({ frame }): boolean => based.some((one) => sameContent(one, frame)))
    .flatMap(({ interval: { start, end }, place, attitude }) => [start, end, ...curveKnots(place), ...curveKnots(attitude)]);
}
