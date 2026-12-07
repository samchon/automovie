import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";

import type { AutoMovieArchetypeEquineBreathing } from "../../animals/AutoMovieArchetypeEquineBreathing";
import { EQUINE_BREATHING_REST_DEPTH } from "./EQUINE_BREATHING_REST_DEPTH";
import { EQUINE_BREATHING_REST_RATE } from "./EQUINE_BREATHING_REST_RATE";
import type { IEquineBreathingRecovery } from "./IEquineBreathingRecovery";

/**
 * The free clock's breath: the rest rate raised by the active recovery, its
 * phase the closed-form integral of the rate.
 *
 * Each recovery's excess rate and depth fall by the minimum-jerk complement
 * `1 - s(u)`; a finished recovery adds half its rate-window product of cycles.
 * @param efforts Admitted efforts in start order, none overlapping.
 */
export function prepareClockEquineBreathing(
  efforts: readonly AutoMovieArchetypeEquineBreathing.IEffort[],
): (t: number) => AutoMovieArchetypeEquineBreathing.IBreath {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  let completed: number = 0;
  const recoveries: readonly IEquineBreathingRecovery[] = efforts.map(
    (effort): IEquineBreathingRecovery => {
      const rate: number = effort.rate - EQUINE_BREATHING_REST_RATE;
      const integral: number = rate * effort.duration;
      const recovery: IEquineBreathingRecovery = {
        start: effort.from,
        duration: effort.duration,
        rate,
        depth: effort.depth - EQUINE_BREATHING_REST_DEPTH,
        completed,
        integral,
      };
      completed += (integral * 0.5) / 60;
      return recovery;
    },
  );
  const started: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      recoveries.length,
      (index: number): number => recoveries[index]!.start,
    );
  return (t: number): AutoMovieArchetypeEquineBreathing.IBreath => {
    let cycles: number = (EQUINE_BREATHING_REST_RATE * t) / 60;
    let rate: number = EQUINE_BREATHING_REST_RATE;
    let depth: number = EQUINE_BREATHING_REST_DEPTH;
    const recovery: IEquineBreathingRecovery | undefined =
      recoveries[started(t) - 1];
    if (recovery !== undefined) {
      const u: number = Math.min(1, (t - recovery.start) / recovery.duration);

      // The integral of 1 - s(u), s the minimum-jerk share 10u³ - 15u⁴ + 6u⁵, is u - (2.5u⁴ - 3u⁵ + u⁶).
      const integral: number = u - (2.5 * u ** 4 - 3 * u ** 5 + u ** 6);
      cycles += recovery.completed;
      cycles += (recovery.integral * integral) / 60;
      if (u < 1) {
        const left: number = 1 - share(u);
        rate += recovery.rate * left;
        depth += recovery.depth * left;
      }
    }
    return { phase: cycles - Math.floor(cycles), rate, depth, locked: false };
  };
}
