import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { motionClockPhrase } from "../staged-motion/partner-sequences/motionClockPhrase";
import { motionMannerTime } from "../phase-clock/motionMannerTime";

/** Prepare the baseball entry, attack, hold and return clock. */
export function prepareBaseballClock(
  hold: number,
  modifiers: IAutoMovieMotionManner.IModifiers,
): IAutoMovieMotionClock {
  const clock: IAutoMovieMotionClock = motionMannerTime(
    motionClockPhrase({
      prepare: 0.8,
      attack: 0.3,
      hold,
      retract: 0.8,
    }),
    modifiers,
  );
  return clock;
}
