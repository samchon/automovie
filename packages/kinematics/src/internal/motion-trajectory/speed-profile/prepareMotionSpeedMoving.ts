import type { IAutoMovieSpeedProfile } from "@automovie/interface";

import type { IMotionSpeedMoving } from "./IMotionSpeedMoving";

/**
 * A reader of the distance and speed inside a phase. Braking is read back from
 * where the phase ends: its speed there is `speed`, its rate minus
 * `acceleration`.
 */
export function prepareMotionSpeedMoving(
  phase: IAutoMovieSpeedProfile.IPhase,
): IMotionSpeedMoving {
  if (phase.anchor === "end") {
    const rate: number = -phase.acceleration;
    return (t: number): Omit<IAutoMovieSpeedProfile.IState, "acceleration"> => {
      const left: number = phase.end - t;
      return {
        distance: phase.to - (phase.speed * left + (rate * left * left) / 2),
        speed: phase.speed + rate * left,
      };
    };
  }
  return (t: number): Omit<IAutoMovieSpeedProfile.IState, "acceleration"> => {
    const into: number = t - phase.start;
    return {
      distance:
        phase.from +
        phase.speed * into +
        (phase.acceleration * into * into) / 2,
      speed: phase.speed + phase.acceleration * into,
    };
  };
}
