import type {
  IAutoMovieMotionOscillator,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareDampedOscillator } from "./internal/secondary/dampedOscillator";

/** Free damped harmonic response, with the same spring on each axis. */
export namespace AutoMovieEngineMotionOscillator {
  /**
   * Prepare the free response from the supplied initial state.
   *
   * The reader takes nonnegative elapsed seconds. Displacement uses the
   * input coordinate's unit, and its rate uses that unit per second.
   *
   * @throws {Error} If frequency is nonpositive or damping is negative.
   */
  export function prepareAdvance(
    props: Omit<IAutoMovieMotionOscillator.IAdvance, "time">,
  ): (t: number) => IAutoMovieMotionOscillator.IState {
    const w: number = omega(props);
    const { state, damping } = props;
    return prepareDampedOscillator(w, damping)(state, ZERO, ZERO);
  }

  /**
   * Seconds for the slowest exponential to decay to the supplied share.
   *
   * The modal estimate follows Ogata (Modern Control Engineering, 5th ed.,
   * §5-3). Zero damping gives infinite settling time.
   *
   * @throws {Error} If frequency is nonpositive or damping is negative.
   */
  export function settling(
    props: IAutoMovieMotionOscillator.ISettling,
  ): number {
    const w: number = omega(props);
    const zeta: number = props.damping;
    const decay: number =
      zeta <= 1 ? zeta * w : w / zeta / (1 + hyperbolic(zeta) / zeta);
    return decay === 0 ? Infinity : -Math.log(props.share) / decay;
  }

  /**
   * Find the first turning point after release at unit rate from zero displacement.
   *
   * Multiply reach by the actual release rate to recover displacement in the
   * release coordinate's unit.
   *
   * @throws {Error} If frequency is nonpositive or damping is negative.
   */
  export function peak(
    props: IAutoMovieMotionOscillator.ISpring,
  ): IAutoMovieMotionOscillator.IPeak {
    const w: number = omega(props);
    const zeta: number = props.damping;
    const scaled: number = peakInRadians(zeta);
    return {
      time: scaled / w,
      // At the peak the sine or hyperbolic sine equals its frequency factor.
      reach: Math.exp(-zeta * scaled) / w,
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
 * The turning point in units of inverse angular frequency.
 *
 * The unit-release solution gives tan(ωdt) = ωd/(ζω) below critical damping
 * and tanh(ωht) = ωh/(ζω) above it (Franklin, Powell and Workman, 3rd ed.,
 * ch. 6). For the latter, cosh(ωht) = ζ and sinh(ωht) = ωh/ω.
 */
function peakInRadians(zeta: number): number {
  if (zeta < 1) {
    const damped: number = Math.sqrt((1 - zeta) * (1 + zeta));
    return Math.atan2(damped, zeta) / damped;
  }
  if (zeta === 1) return 1;
  const split: number = hyperbolic(zeta);
  return Math.asinh(split) / split;
}

/** The overdamped pole split divided by the angular frequency. */
function hyperbolic(zeta: number): number {
  return Math.sqrt(zeta - 1) * Math.sqrt(zeta + 1);
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
