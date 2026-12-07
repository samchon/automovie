import type { IAutoMovieMotionProfile } from "@automovie/interface";

import type { IMotionRestLayout } from "./IMotionRestLayout";

/**
 * A layout sampled `t` seconds after the move begins, from `from`
 * toward `to`: the acceleration phase forward, the cruise, then the braking
 * phase as the acceleration phase mirrored from the end.
 */
export function prepareMotionRestSample(
  layout: IMotionRestLayout,
  from: number,
  to: number,
): (t: number) => IAutoMovieMotionProfile.IState {
  const sign: number = to >= from ? 1 : -1;
  const Ta: number = layout.accelerating;
  const total: number = 2 * Ta + layout.cruising;
  const braking: number = Ta + layout.cruising;
  const reached: number = (layout.peak * Ta) / 2;
  const cruise: number = sign * layout.peak;
  return (t: number): IAutoMovieMotionProfile.IState => {
    if (t <= 0) return { value: from, rate: 0, acceleration: 0 };
    if (t >= total) return { value: to, rate: 0, acceleration: 0 };
    if (t < Ta) {
      const state: IAutoMovieMotionProfile.IState = layout.phase(t);
      return {
        value: from + sign * state.value,
        rate: sign * state.rate,
        acceleration: sign * state.acceleration,
      };
    }
    if (t < braking)
      return {
        value: from + sign * (reached + layout.peak * (t - Ta)),
        rate: cruise,
        acceleration: 0,
      };
    const state: IAutoMovieMotionProfile.IState = layout.phase(total - t);
    return {
      value: to - sign * state.value,
      rate: sign * state.rate,
      acceleration: -sign * state.acceleration,
    };
  };
}
