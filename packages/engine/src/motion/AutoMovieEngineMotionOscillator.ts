import type {
  IAutoMovieMotionOscillator,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { dampedOscillator } from "./internal/secondary/dampedOscillator";

/** Free damped response and compressive support about a loaded rest state. */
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
    return dampedOscillator.prepareDampedOscillator(w, damping)(
      state,
      ZERO,
      ZERO,
    );
  }

  /**
   * Prepare the reciprocal response of two masses joined by a linear spring.
   *
   * The shared centre moves at constant velocity. The offset from the first
   * mass to the second follows the free damped oscillator about its rest, with
   * frequency defined for the reduced mass. If that mass is `m`, stiffness is
   * `m * w²` and its damping coefficient is `2 * m * w * damping`. The rest
   * offset is a fixed world vector. The reader takes constant work per sample.
   *
   * The oscillator's energy cannot increase. Its initial energy bounds the
   * offset error for the whole response, including any initial relative speed.
   *
   * @see {@link https://ocw.mit.edu/courses/res-8-009-introduction-to-oscillations-and-waves-summer-2017/mitres_8_009su17_pset_4.pdf#page=2 MIT Introduction to Oscillations and Waves, Problem Set 4, problem 3}
   * @throws {Error} If either mass or frequency is nonpositive or damping is negative.
   */
  export function preparePair(
    props: IAutoMovieMotionOscillator.IPair,
  ): IAutoMovieMotionOscillator.IPairResponse {
    const { first, second, damping }: IAutoMovieMotionOscillator.IPair = props;
    if (first.mass <= 0 || second.mass <= 0)
      throw new Error(
        "AutoMovieEngineMotionOscillator: both spring masses must be positive",
      );

    const w: number = omega(props);
    const scale: number = Math.max(first.mass, second.mass);
    const firstWeight: number = first.mass === scale ? 1 : first.mass / scale;
    const secondWeight: number = second.mass === scale
      ? 1
      : second.mass / scale;
    const totalWeight: number = firstWeight + secondWeight;
    const firstShare: number = firstWeight / totalWeight;
    const secondShare: number = secondWeight / totalWeight;
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.scale(first.value, firstShare),
      second.value,
      secondShare,
    );
    const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.scale(first.rate, firstShare),
      second.rate,
      secondShare,
    );
    const restOffset: IAutoMovieVector3 = { ...props.restOffset };
    const state: IAutoMovieMotionOscillator.IState = {
      value: AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.subtract(second.value, first.value),
        restOffset,
      ),
      rate: AutoMovieEngineVector3.subtract(second.rate, first.rate),
    };
    const relative: (t: number) => IAutoMovieMotionOscillator.IState =
      dampedOscillator.prepareDampedOscillator(w, damping)(state, ZERO, ZERO);
    return {
      extensionBound: Math.hypot(
        AutoMovieEngineVector3.length(state.value),
        AutoMovieEngineVector3.length(state.rate) / w,
      ),
      at(t: number): IAutoMovieMotionOscillator.IPairSample {
        const { value, rate }: IAutoMovieMotionOscillator.IState = relative(t);
        const offset: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          restOffset,
          value,
        );
        const position: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
          centre,
          velocity,
          t,
        );
        return {
          first: {
            value: AutoMovieEngineVector3.addScaled(
              position,
              offset,
              -secondShare,
            ),
            rate: AutoMovieEngineVector3.addScaled(velocity, rate, -secondShare),
          },
          second: {
            value: AutoMovieEngineVector3.addScaled(
              position,
              offset,
              firstShare,
            ),
            rate: AutoMovieEngineVector3.addScaled(velocity, rate, firstShare),
          },
        };
      },
    };
  }

  /** The normal component of an arriving mass over a spring-damper support. */
  export interface ISupport {
    /** The loaded system's undamped frequency, hertz. */
    frequency: number;
    /** Inward normal speed at first contact, metres per second. */
    speed: number;
    /** The sustained inward acceleration, such as gravity, metres per second squared. */
    acceleration: number;
    /** The material's available travel before reaching its core, metres. */
    travel: number;
  }

  /** Compression of the support and its derivative at a single instant. */
  export interface ISupportSample {
    /** Metres inward from the unloaded face. */
    depth: number;
    /** Inward depth rate, metres per second. Negative on unloading. */
    speed: number;
  }

  /** A response that remains compressive and within the material's travel. */
  export interface ISupportSuccess {
    success: true;
    /** Greatest depth, including the static limit, metres. */
    peak: number;
    /** Depth under the sustained load at rest, metres. */
    settledDepth: number;
    /** Read at nonnegative elapsed seconds after first contact. */
    at(t: number): ISupportSample;
  }

  /** A response outside the domain of an attached compressive support. */
  export interface ISupportFailure {
    success: false;
    type: "parameter" | "travel" | "separation";
  }

  /**
   * Prepare a single critically damped support mode from an arriving velocity.
   *
   * Shift the free oscillator by the static compression `a / w²` under the
   * sustained load. The support is only valid while its ground reaction can
   * push throughout the motion and while the required depth fits the supplied
   * material. This is a single mode for display. Measured responses of actual
   * gymnastics mats use multiple viscoelastic modes (Mills, Pain and Yeadon,
   * 2006, https://doi.org/10.1123/jab.22.2.103).
   */
  export function prepareSupport(props: ISupport): ISupportSuccess | ISupportFailure {
    const { frequency, speed, acceleration, travel } = props;
    if (frequency <= 0 || speed < 0 || acceleration <= 0 || travel <= 0)
      return { success: false, type: "parameter" };
    const w: number = 2 * Math.PI * frequency;
    const settledDepth: number = acceleration / w / w;
    const rateScale: number = acceleration / w;
    const excess: number = speed / rateScale - 1;
    // With s = w*t, x/xStatic = 1 + (excess*s - 1)*exp(-s).
    // The derivative vanishes at 1 + 1/excess when there is an overshoot.
    const peak: number = excess <= 0
      ? settledDepth
      : settledDepth * (1 + excess * Math.exp(-1 - 1 / excess));
    if (peak > travel) return { success: false, type: "travel" };
    // In units of the static load, the minimum reaction after overshoot is
    // 1 - excess*exp(-3 - 1/excess). Without overshoot it stays compressive.
    if (excess > 0 && excess * Math.exp(-3 - 1 / excess) > 1)
      return { success: false, type: "separation" };
    const read: ReturnType<typeof prepareAdvance> = prepareAdvance({
      frequency,
      damping: 1,
      state: {
        value: { x: -settledDepth, y: 0, z: 0 },
        rate: { x: speed, y: 0, z: 0 },
      },
    });
    return {
      success: true,
      peak,
      settledDepth,
      at: (t: number): ISupportSample => {
        if (t === Infinity) return { depth: settledDepth, speed: 0 };
        const state: IAutoMovieMotionOscillator.IState = read(t);
        return { depth: settledDepth + state.value.x, speed: state.rate.x };
      },
    };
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
