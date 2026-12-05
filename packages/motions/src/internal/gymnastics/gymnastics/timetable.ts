import type { IAutoMovieMotionManner, IAutoMovieMotionClock } from "@automovie/interface";
import { motionClock } from "../../phase-clock/motionClock";
import { motionClockPhrase } from "../../staged-motion/partner-sequences/motionClockPhrase";
import { motionMannerTime } from "../../phase-clock/motionMannerTime";

import { ENTER as GYMNASTICS_ENTER } from "./ENTER";

/**
 * The gymnastics's timetable: entered over `ENTER`, held `hold`, left over
 * `ENTER`, the manner's tempo and hold factor applied, with its own cues.
 * Parameter hold: The held seconds.
 * Parameter modifiers: The manner's timing.
 * Returns: The clock.
 */
export function timetable(
  hold: number,
  modifiers: IAutoMovieMotionManner.IModifiers,
): IAutoMovieMotionClock {
  const timed: IAutoMovieMotionClock = motionMannerTime(
    motionClockPhrase({
      prepare: GYMNASTICS_ENTER,
      attack: 0,
      hold,
      retract: GYMNASTICS_ENTER,
    }),
    modifiers,
  );
  // The exit mirrors the entry: the legs swing down over the hands first,
  // the feet landing at `release` half way through, and the trunk unfolds
  // over the standing feet after it.
  const clock: IAutoMovieMotionClock = motionClock(timed.end, [
    ...timed.instants,
    { name: "handsDown", time: timed.time("ready") / 2 },
    { name: "inverted", time: timed.time("ready") },
    {
      name: "release",
      time: (timed.time("relax") + timed.end) / 2,
    },
  ]);
  return clock;
}
