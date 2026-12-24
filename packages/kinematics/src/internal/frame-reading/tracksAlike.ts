import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { curveChanges } from "../least-work/curveChanges";
import { innerFrames } from "../statement-measuring/innerFrames";
import { sameContent } from "./sameContent";

type ITracks = readonly AutoMovieKinematicsFrameReading.ITrack[];

/** Whether everything that some frames read of another movement goes the same way in two lists of tracks. */
export function tracksAlike(frames: readonly IAutoMovieResolvedFrame[], before: ITracks, now: ITracks): boolean {
  if (before === now) return true;
  return innerFrames(frames, "base").every((frame): boolean => {
    const [was, is] = [before, now].map((tracks) => tracks.find((one) => sameContent(one.frame, frame)));
    if (was === undefined || is === undefined) return was === is;
    return sameContent(was.interval, is.interval)
      && curveChanges(was.place, is.place, is.interval).length === 0
      && curveChanges(was.attitude, is.attitude, is.interval).length === 0;
  });
}
