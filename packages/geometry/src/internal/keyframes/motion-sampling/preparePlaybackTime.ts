import type {
  AutoMovieGeometryMotionSampling,
} from "../../../motion/interpolation/AutoMovieGeometryMotionSampling";
import { clipPlaybackWindow } from "./clipPlaybackWindow";
import { playbackBoundary } from "./playbackBoundary";
import { playbackSecond } from "./playbackSecond";
import { preparePlaybackClock } from "./preparePlaybackClock";

/**
 * Prepare a playback clock before choosing an approach side.
 *
 * The initial and final instants pin the interior approach of the window.
 * Use finite queries on an unbounded periodic clock. The source reader owns
 * its value and any derivative at the selected time and side.
 */
export function preparePlaybackTime(
  props: AutoMovieGeometryMotionSampling.IPlaybackTime,
): AutoMovieGeometryMotionSampling.PlaybackTimeResult<AutoMovieGeometryMotionSampling.IBindPlaybackSide> {
  const prepared: ReturnType<
    typeof preparePlaybackClock<AutoMovieGeometryMotionSampling.IPlaybackSecond>
  > = preparePlaybackClock(props, playbackSecond);
  if (!prepared.success) return prepared;
  return {
    success: true,
    value: clipPlaybackWindow(prepared.value, playbackBoundary),
  };
}
