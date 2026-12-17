import type {
  AutoMovieCoreMotionSampling,
} from "../../../motion/interpolation/AutoMovieCoreMotionSampling";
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
  props: AutoMovieCoreMotionSampling.IPlaybackTime,
): AutoMovieCoreMotionSampling.PlaybackTimeResult<AutoMovieCoreMotionSampling.IBindPlaybackSide> {
  const prepared: ReturnType<
    typeof preparePlaybackClock<AutoMovieCoreMotionSampling.IPlaybackSecond>
  > = preparePlaybackClock(props, playbackSecond);
  if (!prepared.success) return prepared;
  return {
    success: true,
    value: clipPlaybackWindow(prepared.value, playbackBoundary),
  };
}
