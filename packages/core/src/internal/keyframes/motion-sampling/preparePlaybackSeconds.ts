import type { AutoMovieCoreMotionSampling } from "../../../motion/interpolation/AutoMovieCoreMotionSampling";
import type { IPlaybackBoundary } from "./IPlaybackBoundary";
import { clipPlaybackWindow } from "./clipPlaybackWindow";
import { preparePlaybackClock } from "./preparePlaybackClock";
import { scalarSecond } from "./scalarSecond";

/** Project only local seconds, avoiding a differential record at each read. */
export function preparePlaybackSeconds(
  props: AutoMovieCoreMotionSampling.IPlaybackTime,
): AutoMovieCoreMotionSampling.PlaybackTimeResult<(t: number) => number> {
  const prepared: ReturnType<typeof preparePlaybackClock<number>> = preparePlaybackClock(
    props,
    scalarSecond,
  );
  if (!prepared.success) return prepared;
  return {
    success: true,
    value: clipPlaybackWindow(prepared.value, (
      time: number,
    ): IPlaybackBoundary<number> =>
      ({ inward: time, both: time, held: time }))("after"),
  };
}
