import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";

/** Stateless scalar envelopes in seconds, ratios and radians. */
export namespace AutoMovieEngineEnvelope {
  /**
   * Prepare the linear interpolation of one scalar, `from · (1 − ratio) + to ·
   * ratio`.
   *
   * The weighted form reaches finite endpoints without subtraction drift.
   * Ratios outside `[0, 1]` extrapolate along the same line.
   *
   * @param from Value at `ratio = 0`.
   * @param to Value at `ratio = 1`.
   * @returns The reader of an interpolation ratio, normally in `[0, 1]`.
   */
  export function prepareLerp(
    from: number,
    to: number,
  ): (ratio: number) => number {
    return (ratio: number): number => from * (1 - ratio) + to * ratio;
  }
  /** Prepare the cubic smoothstep, which has zero endpoint slope. */
  export function prepareSmooth(): (ratio: number) => number {
    return (ratio: number): number => {
      const u: number = AutoMovieEngineMath.clampUnitInterval(ratio);
      return u * u * (3 - 2 * u);
    };
  }
  /**
   * Prepare the quintic smootherstep, which has zero endpoint slope and
   * curvature.
   */
  export function prepareSmoother(): (ratio: number) => number {
    return (ratio: number): number => {
      const u: number = AutoMovieEngineMath.clampUnitInterval(ratio);
      return u * u * u * (u * (6 * u - 15) + 10);
    };
  }
  /**
   * Prepare the cubic ease-out, distinct from the named quadratic motion
   * easing.
   */
  export function prepareOut(): (ratio: number) => number {
    return (ratio: number): number => {
      const u: number = AutoMovieEngineMath.clampUnitInterval(ratio);
      return 1 - (1 - u) ** 3;
    };
  }
  /**
   * Prepare a smooth interval ratio; a collapsed interval is a closed-end step.
   */
  export function prepareRamp(
    start: number,
    end: number,
  ): (t: number) => number {
    if (end <= start) return (t: number): number => (t >= end ? 1 : 0);
    const smooth: (ratio: number) => number = prepareSmooth();
    const span: number = end - start;
    return (t: number): number => smooth((t - start) / span);
  }
  /** Prepare a rise, hold and release through ordered seconds a,b,c,d. */
  export function preparePlateau(
    a: number,
    b: number,
    c: number,
    d: number,
  ): (t: number) => number {
    const rise: (t: number) => number = prepareRamp(a, b);
    const release: (t: number) => number = prepareRamp(c, d);
    return (t: number): number => {
      if (t < a || t >= d) return 0;
      if (t < b) return rise(t);
      if (t < c) return 1;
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
   * Prepare the shortest-arc interpolation in radians, preserving both pi
   * endpoints.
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
