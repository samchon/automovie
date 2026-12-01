import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionPhraseDurations,
} from "@automovie/interface";

import { motionClock } from "./motionClock";

/*
 * The standard instants of a phrase in time order, between `start` and `end`:
 * the synchronisation points BML 1.0 gives every behaviour.
 */
const MOTION_CLOCK_PHRASE: readonly [
  "ready",
  "strokeStart",
  "stroke",
  "strokeEnd",
  "relax",
] = ["ready", "strokeStart", "stroke", "strokeEnd", "relax"];

/*
 * A clock with the standard instants of a phrase: `start`, `ready`,
 * `strokeStart`, `stroke` (the instant of contact or of greatest extent),
 * `strokeEnd`, `relax`, `end`. A phase of no length puts its two instants at
 * one time, so every phrase has every name and two actions can be aligned by
 * any of them.
 * Parameter durations: The six phase lengths.
 * Returns: The clock.
 * On a negative length, or a phrase of no length.
 */
export function motionClockPhrase(
  durations: IAutoMovieMotionPhraseDurations,
): IAutoMovieMotionClock {
  const lengths: readonly number[] = [
    durations.prepare,
    durations.wait ?? 0,
    durations.attack,
    durations.follow ?? 0,
    durations.hold ?? 0,
    durations.retract,
  ];
  const instants: IAutoMovieMotionClockInstant[] = [];
  let seconds: number = 0;
  lengths.forEach((length: number, i: number): void => {
    if (length < 0) throw new Error("A phrase's phase has a negative length");
    seconds += length;
    if (i < MOTION_CLOCK_PHRASE.length) instants.push({ name: MOTION_CLOCK_PHRASE[i]!, seconds });
  });
  return motionClock(seconds, instants);
}
