import {
  prepareAngle as prepareAngleImplementation,
  prepareLerp as prepareLerpImplementation,
  prepareOut as prepareOutImplementation,
  preparePlateau as preparePlateauImplementation,
  preparePulse as preparePulseImplementation,
  prepareRamp as prepareRampImplementation,
  prepareSmooth as prepareSmoothImplementation,
  prepareSmoother as prepareSmootherImplementation,
} from "../internal/keyframes/motionEnvelopes";

/** Scalar envelopes with local-second windows and dimensionless weights. */
export namespace AutoMovieEngineEnvelope {
  /**
   * Prepare scalar interpolation with exact finite endpoints.
   *
   * Ratios outside [0, 1] extrapolate.
   */
  export function prepareLerp(
    from: number,
    to: number,
  ): (ratio: number) => number {
    return prepareLerpImplementation(from, to);
  }
  /**
   * Prepare cubic smoothstep with its input clamped to [0, 1].
   *
   * Godot 7c97c297793c, `core/math/math_funcs.h`, `Math::smoothstep`.
   */
  export function prepareSmooth(): (ratio: number) => number {
    return prepareSmoothImplementation();
  }
  /**
   * Prepare quintic smootherstep with its input clamped to [0, 1].
   *
   * Both endpoint derivatives through second order are zero.
   * Uses the normalized minimum-jerk polynomial of Flash and Hogan (1985).
   */
  export function prepareSmoother(): (ratio: number) => number {
    return prepareSmootherImplementation();
  }
  /**
   * Prepare cubic ease-out with its input clamped to [0, 1].
   *
   * Godot 7c97c297793c, `scene/animation/easing_equations.h`, `Cubic::out`.
   */
  export function prepareOut(): (ratio: number) => number {
    return prepareOutImplementation();
  }
  /**
   * Prepare a smooth rise over local seconds.
   *
   * When `end <= start`, the rise steps to 1 at `end`.
   */
  export function prepareRamp(
    start: number,
    end: number,
  ): (t: number) => number {
    return prepareRampImplementation(start, end);
  }
  /**
   * Prepare a rise, hold and release through four ordered local seconds.
   *
   * Return 0 outside [start, end). Equal adjacent times omit that stage.
   */
  export function preparePlateau(
    start: number,
    riseEnd: number,
    releaseStart: number,
    end: number,
  ): (t: number) => number {
    return preparePlateauImplementation(start, riseEnd, releaseStart, end);
  }
  /** Prepare one smooth rise and release with no hold. */
  export function preparePulse(
    start: number,
    peak: number,
    end: number,
  ): (t: number) => number {
    return preparePulseImplementation(start, peak, end);
  }
  /**
   * Prepare shortest-arc interpolation in radians.
   *
   * A half-turn keeps its wrapped sign. The result is relative to `from`
   * and can lie outside [−π, π].
   */
  export function prepareAngle(
    from: number,
    to: number,
  ): (ratio: number) => number {
    return prepareAngleImplementation(from, to);
  }
}
