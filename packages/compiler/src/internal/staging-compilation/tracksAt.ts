import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading } from "@automovie/kinematics";

import { isSameFrame } from "./isSameFrame";
import { readFrameCurves } from "./readFrameCurves";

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
    const { interval: { start, end }, place, attitude } = track;
    // At its first and at its last second it has a velocity on one side alone.
    const inside: AutoMovieCompilerSide = second <= start
      ? "right"
      : second >= end
        ? "left"
        : side;
    kept.push({ frame, ...readFrameCurves(place, attitude, second, inside) });
  };
  frames.forEach(walk);
  return kept;
}
