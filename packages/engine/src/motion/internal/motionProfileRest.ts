import type { IAutoMovieMotionProfile } from "@automovie/interface";

/*
 * Rest-to-rest moves under caps, laid out in closed form as one symmetric
 * acceleration phase, a cruise and the acceleration phase mirrored in time.
 *
 * The trapezoid is the bang-coast-bang profile under a rate and an
 * acceleration cap. The jerk-limited profile is the double-S of Biagiotti and
 * Melchiorri (Trajectory Planning for Automatic Machines and Robots, Springer
 * 2008, section 3.4, equations 3.25 to 3.30) for zero boundary rates and
 * symmetric caps, whose acceleration phase is itself a jerk ramp, a constant
 * acceleration and a jerk ramp down. Both phases are mirror images, so the
 * braking half is evaluated back from the end: the move lands on its target
 * value and rest exactly, with no rounding carried in from the phases before.
 */
export namespace motionProfileRest {
  /*
   * A laid rest-to-rest move: `accelerating` seconds of the acceleration
   * phase, `cruising` seconds at `peak` and the mirrored braking phase.
   */
  export interface ILayout {
    /* The distance covered, in the joint's unit, at least 0. */
    distance: number;

    /* Seconds of the acceleration phase. */
    accelerating: number;

    /* Seconds at the peak rate. */
    cruising: number;

    /* The peak rate reached, the joint's unit per second. */
    peak: number;

    /* The acceleration phase from rest at a second into it, in [0, accelerating]. */
    phase: (t: number) => IAutoMovieMotionProfile.IState;
  }

  /*
   * The trapezoid's layout over a distance. A distance of at least `rate^2 /
   * acceleration` reaches the rate cap after `rate / acceleration` seconds and
   * cruises for the rest; a shorter one is a triangle peaking at `sqrt(D a)`.
   */
  export function prepareTrapezoid(
    distance: number,
    rate: number,
    acceleration: number,
  ): ILayout {
    const reaches: boolean = distance * acceleration >= rate * rate;
    const accelerating: number = reaches
      ? rate / acceleration
      : Math.sqrt(distance / acceleration);
    const peak: number = reaches ? rate : acceleration * accelerating;
    return {
      distance,
      accelerating,
      cruising: reaches ? (distance - (rate * rate) / acceleration) / rate : 0,
      peak,
      phase: (t: number): IAutoMovieMotionProfile.IState => ({
        value: (acceleration * t * t) / 2,
        rate: acceleration * t,
        acceleration,
      }),
    };
  }

  /*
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
  export function prepareJerkLimited(
    distance: number,
    rate: number,
    acceleration: number,
    jerk: number,
  ): ILayout {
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

  /*
   * A layout sampled `t` seconds after the move begins, from `from`
   * toward `to`: the acceleration phase forward, the cruise, then the braking
   * phase as the acceleration phase mirrored from the end.
   */
  export function prepareSample(
    layout: ILayout,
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
}
