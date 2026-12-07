import type { IAutoMovieMotionProfile } from "@automovie/interface";

import type { IMotionRestLayout } from "./IMotionRestLayout";

/**
 * The double-S layout over a distance. With rate times jerk at least the
 * acceleration squared the acceleration cap is reached, ramping for
 * `Tj = a / j` within an acceleration phase of `Tj + v / a`; otherwise the
 * phase is two jerk ramps of `sqrt(v / j)`. When the two phases already
 * cover more than the distance no cruise is left: with the acceleration cap
 * reached the phase solves `a (Ta - Tj) Ta = D` (the phase covers half the
 * peak rate times its length and the peak rate is `a (Ta - Tj)`), and when
 * that leaves no constant-acceleration stretch the phase is two ramps of
 * `cbrt(D / 2 j)`, covering `2 j Tj^3`.
 */
export function prepareMotionRestJerkLimited(
  distance: number,
  rate: number,
  acceleration: number,
  jerk: number,
): IMotionRestLayout {
  let ramp: number;
  let accelerating: number;
  if (rate * jerk >= acceleration * acceleration) {
    ramp = acceleration / jerk;
    accelerating = ramp + rate / acceleration;
  } else {
    ramp = Math.sqrt(rate / jerk);
    accelerating = 2 * ramp;
  }
  let cruising: number = distance / rate - accelerating;
  if (cruising < 0) {
    cruising = 0;
    ramp = acceleration / jerk;
    accelerating =
      (ramp + Math.sqrt(ramp * ramp + (4 * distance) / acceleration)) / 2;
    if (accelerating < 2 * ramp) {
      ramp = Math.cbrt(distance / (2 * jerk));
      accelerating = 2 * ramp;
    }
  }
  const top: number = jerk * ramp;
  const peak: number = top * (accelerating - ramp);
  const Ta: number = accelerating;
  const falling: number = Ta - ramp;
  return {
    distance,
    accelerating,
    cruising,
    peak,
    phase: (t: number): IAutoMovieMotionProfile.IState => {
      if (t < ramp)
        return {
          value: (jerk * t * t * t) / 6,
          rate: (jerk * t * t) / 2,
          acceleration: jerk * t,
        };
      if (t < falling)
        return {
          value: (top / 6) * (3 * t * t - 3 * ramp * t + ramp * ramp),
          rate: top * (t - ramp / 2),
          acceleration: top,
        };
      // The last ramp, read back from the phase's end where the rate peaks.
      const left: number = Ta - t;
      return {
        value:
          (peak * Ta) / 2 - peak * left + (jerk * left * left * left) / 6,
        rate: peak - (jerk * left * left) / 2,
        acceleration: jerk * left,
      };
    },
  };
}
