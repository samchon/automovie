import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { sideWithin } from "../schedule-setting/sideWithin";
import { isSameFrame } from "./isSameFrame";

/**
 * Read at one second every frame that belongs to another movement, among some frames and those of
 * which they are made.
 *
 * One that stays from another moment or that has a delay is not looked into, because its inner frame is
 * read at that second. A frame without a track there has no entry, and whoever places it tells that.
 */
export function tracksAt(
  tracks: readonly AutoMovieKinematicsFrameReading.ITrack[],
  frames: readonly IAutoMovieResolvedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsFrameReading.IKept[] {
  const kept: AutoMovieKinematicsFrameReading.IKept[] = [];
  const walk = (frame: IAutoMovieResolvedFrame): void => {
    if (
      frame.type !== "derived" ||
      frame.rule.type === "held" ||
      frame.rule.type === "delayed"
    )
      return;
    if (frame.rule.type !== "base") {
      frame.of.forEach(walk);
      return;
    }
    const track: AutoMovieKinematicsFrameReading.ITrack | undefined = tracks.find(
      (one) => one.interval.start <= second && second <= one.interval.end && isSameFrame(one.frame, frame),
    );
    if (track === undefined) return;
    const { interval, place, attitude } = track;
    kept.push({
      frame,
      ...readFrameCurves(
        place,
        attitude,
        second,
        sideWithin(interval, second, side),
      ),
    });
  };
  frames.forEach(walk);
  return kept;
}
