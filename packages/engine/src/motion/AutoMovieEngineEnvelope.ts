import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";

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
    return (ratio: number): number => from * (1 - ratio) + to * ratio;
  }
  /**
   * Prepare cubic smoothstep with its input clamped to [0, 1].
   *
   * Godot 7c97c297793c, `core/math/math_funcs.h`, `Math::smoothstep`.
   */
  export function prepareSmooth(): (ratio: number) => number {
    return (ratio: number): number => {
      const u: number = AutoMovieEngineMath.clampUnitInterval(ratio);
      return u * u * (3 - 2 * u);
    };
  }
  /**
   * Prepare quintic smootherstep with its input clamped to [0, 1].
   *
   * Both endpoint derivatives through second order are zero.
   * Uses the normalized minimum-jerk polynomial of Flash and Hogan (1985).
   */
  export function prepareSmoother(): (ratio: number) => number {
    return (ratio: number): number => {
      const u: number = AutoMovieEngineMath.clampUnitInterval(ratio);
      return u * u * u * (u * (6 * u - 15) + 10);
    };
  }
  /**
   * Prepare cubic ease-out with its input clamped to [0, 1].
   *
   * Godot 7c97c297793c, `scene/animation/easing_equations.h`, `Cubic::out`.
   */
  export function prepareOut(): (ratio: number) => number {
    return (ratio: number): number => {
      const u: number = AutoMovieEngineMath.clampUnitInterval(ratio);
      return 1 - (1 - u) ** 3;
    };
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
    if (end <= start) return (t: number): number => (t >= end ? 1 : 0);
    const smooth: (ratio: number) => number = prepareSmooth();
    const duration: number = end - start;
    return (t: number): number => smooth((t - start) / duration);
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
    const rise: (t: number) => number = prepareRamp(start, riseEnd);
    const release: (t: number) => number = prepareRamp(releaseStart, end);
    return (t: number): number => {
      if (t < start || t >= end) return 0;
      if (t < riseEnd) return rise(t);
      if (t < releaseStart) return 1;
      return 1 - release(t);
    };
  }
  /** Prepare one smooth rise and release with no hold. */
  export function preparePulse(
    start: number,
    peak: number,
    end: number,
  ): (t: number) => number {
    return preparePlateau(start, peak, peak, end);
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
    let delta: number = (to - from) % (2 * Math.PI);
    if (delta > Math.PI) delta -= 2 * Math.PI;
    if (delta < -Math.PI) delta += 2 * Math.PI;
    const turn: number = delta;
    return (ratio: number): number => from + turn * ratio;
  }
}
