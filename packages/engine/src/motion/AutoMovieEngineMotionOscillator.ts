import type {
  IAutoMovieMotionOscillator,
  IAutoMovieVector3,
} from "@automovie/interface";

import { dampedOscillator } from "./internal/secondary/dampedOscillator";

/**
 * A free damped harmonic oscillator in closed form, for any entity: a hand
 * giving with a caught ball, a sprung part settling after a knock.
 *
 * The response is the exact solution of `x'' + 2ζω x' + ω² x = 0`, `ω = 2π f`,
 * per axis, from the kernel `AutoMovieEngineMotionSecondary` and
 * `AutoMovieEngineMotionSuspension` share. Under damping the displacement is
 * `e^(-ζωt) (x0 cos(ω_d t) + (v0 + ζω x0) sin(ω_d t) / ω_d)` with `ω_d = ω
 * sqrt(1 - ζ²)`; the critical and overdamped limits are kept exact (Franklin,
 * Powell and Workman, Digital Control of Dynamic Systems, 3rd ed., 1998, ch.
 * 6). A read is a pure function of the elapsed seconds, so any sampling rate
 * and any order of reads gives the same values.
 */
export namespace AutoMovieEngineMotionOscillator {
  /**
   * Prepare the oscillator's state by the seconds after a start state.
   *
   * @param props The start state, the frequency and the damping ratio.
   * @returns The reader of the seconds since the start: the displacement and
   *   its rate then.
   * @throws {Error} When the frequency is not positive or the damping ratio is
   *   negative.
   */
  export function prepareAdvance(
    props: Omit<IAutoMovieMotionOscillator.IAdvance, "seconds">,
  ): (t: number) => IAutoMovieMotionOscillator.IState {
    const w: number = omega(props);
    const { state, damping } = props;
    return (t: number): IAutoMovieMotionOscillator.IState =>
      dampedOscillator(state, ZERO, ZERO, w, damping, t);
  }

  /**
   * The farthest excursion of an oscillator released from rest with a unit
   * initial rate: the turning point's time and its displacement per unit of
   * rate. Scaling the rate scales the displacement and keeps the time, so a
   * caller that must stay within a depth takes the rate `depth / reach`.
   *
   * The turning point is where the rate first returns to zero: `atan2(ω_d, ζω)
   * / ω_d` under damping, `1 / ω` at critical damping and `ln(s₂ / s₁) / (s₁ -
   * s₂)` above it, with `s₁,₂ = -ζω ± ω sqrt(ζ² - 1)`.
   *
   * @param props The frequency and the damping ratio.
   * @returns The turning point's seconds and the displacement per unit rate.
   * @throws {Error} When the frequency is not positive or the damping ratio is
   *   negative.
   */
  /**
   * The settling time: the seconds after which the free response's slowest
   * exponential, `e^(-ζωt)` up to critical damping and the slow real pole
   * `e^(-ω(ζ - sqrt(ζ² - 1))t)` above it, stays within a share of its start
   * (the 2 % settling time of control engineering, about `4 / ζω` under
   * damping; Ogata, Modern Control Engineering, 5th ed., 2010, §5-3). An
   * undamped spring never settles.
   *
   * @param props The frequency, the damping ratio and the share, in (0, 1).
   * @returns Seconds, positive; `Infinity` for zero damping.
   * @throws {Error} When the frequency is not positive or the damping ratio is
   *   negative.
   */
  export function settling(
    props: IAutoMovieMotionOscillator.ISettling,
  ): number {
    const w: number = omega(props);
    const zeta: number = props.damping;
    // The response's slowest exponential: e^(-ζωt) up to critical damping,
    // the slow real pole above it.
    const decay: number =
      zeta <= 1 ? zeta * w : w * (zeta - Math.sqrt(zeta * zeta - 1));
    return decay === 0 ? Infinity : Math.log(1 / props.share) / decay;
  }

  /**
   * When and how far a spring released from rest with a unit rate first
   * swings: the turning point of `x'' + 2 zeta w x' + w^2 x = 0` from `x = 0`,
   * `x' = 1`, `w = 2 pi frequency`.
   *
   * @param props The spring: natural frequency, hertz, positive; damping
   *   ratio, not negative.
   * @returns The seconds to the turning point and the displacement there per
   *   metre per second of release rate, seconds; scale the displacement by the
   *   actual release rate.
   */
  export function peak(
    props: IAutoMovieMotionOscillator.ISpring,
  ): IAutoMovieMotionOscillator.IPeak {
    const w: number = omega(props);
    const zeta: number = props.damping;
    const t: number =
      zeta < 1
        ? Math.atan2(w * Math.sqrt(1 - zeta * zeta), zeta * w) /
          (w * Math.sqrt(1 - zeta * zeta))
        : zeta === 1
          ? 1 / w
          : turning(w, zeta);
    return {
      seconds: t,
      reach: dampedOscillator(UNIT, ZERO, ZERO, w, zeta, t).value.x,
    };
  }
}

/*
 * The angular frequency, refusing a spring the closed form cannot read.
 */
function omega(spring: IAutoMovieMotionOscillator.ISpring): number {
  if (spring.frequency <= 0)
    throw new Error(
      `AutoMovieEngineMotionOscillator: the frequency ${spring.frequency} Hz is not positive`,
    );
  if (spring.damping < 0)
    throw new Error(
      `AutoMovieEngineMotionOscillator: the damping ratio ${spring.damping} is negative`,
    );
  return 2 * Math.PI * spring.frequency;
}

/*
 * The overdamped turning point: x is proportional to e^(s1 t) - e^(s2 t), whose
 * rate vanishes where s1 e^(s1 t) = s2 e^(s2 t).
 */
function turning(w: number, zeta: number): number {
  const split: number = w * Math.sqrt(zeta * zeta - 1);
  const slow: number = -zeta * w + split;
  const fast: number = -zeta * w - split;
  return Math.log(fast / slow) / (slow - fast);
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

const UNIT: IAutoMovieMotionOscillator.IState = {
  value: ZERO,
  rate: { x: 1, y: 0, z: 0 },
};
