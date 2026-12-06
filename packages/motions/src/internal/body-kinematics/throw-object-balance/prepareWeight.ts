import type { IAutoMovieMotionClock } from "@automovie/interface";
import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import {
  prepareMotionClock,
} from "../../floor-support/kneeling/prepareMotionClock";

/**
 * The balance hand's weight: in over the windup and out over the recovery.
 */
export function prepareWeight(clock: IAutoMovieMotionClock): (t: number) => number {
  const rise = prepareMotionClock(clock, "windup", "cocked").linear;
  const fall = prepareMotionClock(clock, "recover", "end").linear;
  const jerk = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  return (t: number): number => jerk(rise(t)) * (1 - jerk(fall(t)));
}
