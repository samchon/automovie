import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionClockPhase,
} from "@automovie/interface";

import { motionClock } from "../../internal/phase-clock/motionClock";

/*
 * A clock from phases laid end to end: each phase's name is the instant that
 * opens it, and the duration is the sum of the lengths.
 * Parameter phases: The phases in order.
 * Returns: The clock.
 * On a negative length, or what of refuses.
 */
export function motionClockSequence(
  phases: readonly IAutoMovieMotionClockPhase[],
): IAutoMovieMotionClock {
  const instants: IAutoMovieMotionClockInstant[] = [];
  let time: number = 0;
  for (const phase of phases) {
    if (phase.duration < 0)
      throw new Error(`The phase "${phase.name}" has a negative length`);
    instants.push({ name: phase.name, time: time });
    time += phase.duration;
  }
  return motionClock(time, instants);
}
