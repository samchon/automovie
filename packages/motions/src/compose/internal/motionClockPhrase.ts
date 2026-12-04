import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionPhraseDurations,
} from "@automovie/interface";

import { motionClock } from "../../internal/phase-clock/motionClock";

/*
 * A clock with the standard instants of a phrase in time order: `start`,
 * `ready`, `strokeStart`, `stroke` (the instant of contact or of greatest
 * extent), `strokeEnd`, `relax`, `end`, the synchronisation points BML 1.0
 * gives every behaviour. A phase of no length puts its two instants at
 * one time, so every phrase has every name and two actions can be aligned by
 * any of them.
 * Parameter durations: The six phase lengths.
 * Returns: The clock.
 * On a negative length, or a phrase of no length.
 */
export function motionClockPhrase(
  durations: IAutoMovieMotionPhraseDurations,
): IAutoMovieMotionClock {
  const wait: number = durations.delay ?? 0;
  const follow: number = durations.follow ?? 0;
  const hold: number = durations.hold ?? 0;
  for (const length of [
    durations.prepare,
    wait,
    durations.attack,
    follow,
    hold,
    durations.retract,
  ])
    if (length < 0) throw new Error("A phrase's phase has a negative length");
  const ready: number = durations.prepare;
  const strokeStart: number = ready + wait;
  const stroke: number = strokeStart + durations.attack;
  const strokeEnd: number = stroke + follow;
  const relax: number = strokeEnd + hold;
  return motionClock(relax + durations.retract, [
    { name: "ready", time: ready },
    { name: "strokeStart", time: strokeStart },
    { name: "stroke", time: stroke },
    { name: "strokeEnd", time: strokeEnd },
    { name: "relax", time: relax },
  ]);
}
