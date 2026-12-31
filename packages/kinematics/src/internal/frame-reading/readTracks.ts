import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IPlaceState } from "../least-work/IPlaceState";
import { readPlace } from "../least-work/readPlace";
import { basedFrames } from "./basedFrames";
import { findTrack } from "./findTrack";

/**
 * Read at one second every frame with curves of its own that some frames are made of: those of another
 * movement and those on a loose part.
 *
 * One without a track there has no entry, and whoever places it tells that.
 */
export function readTracks(
  tracks: readonly AutoMovieKinematicsFrameReading.ITrack[],
  frames: readonly IAutoMovieResolvedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsFrameReading.IKept[] {
  if (tracks.length === 0) return [];
  return basedFrames(frames).flatMap((
    frame,
  ): readonly AutoMovieKinematicsFrameReading.IKept[] => {
    const track: AutoMovieKinematicsFrameReading.ITrack | undefined = findTrack(tracks, frame, { start: second, end: second });
    if (track === undefined) return [];
    const { start, end }: IAutoMovieMotionInterval = track.interval;
    // At its first and at its last second it has a velocity on one side alone.
    const inside: AutoMovieCompilerSide = second <= start ? "right" : second >= end ? "left" : side;
    const there: IPlaceState | string = readPlace(track.place, track.attitude, second, inside);
    return typeof there === "string" ? [] : [{ frame, ...there }];
  });
}
