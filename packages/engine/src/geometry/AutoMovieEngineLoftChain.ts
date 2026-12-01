import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { AutoMovieEngineHarmonicCurve } from "./AutoMovieEngineHarmonicCurve";
import { AutoMovieEngineLoftFrame } from "./AutoMovieEngineLoftFrame";
import { AutoMovieEngineLoftPoint } from "./AutoMovieEngineLoftPoint";
import { loftChainSampling } from "./internal/loftChainSampling";

/**
 * Read a chain from its immutable principal values and explicit
 * interpolation/source data.
 *
 * Ordinary coefficients and lift retain cubic/quintic physical-station Hermite
 * interpolation. Capped coefficientSource rows instead interpolate in their
 * declared common root/angle coordinate and carry derivatives to station.
 * Matching frameSource rows read their actual analytic axis; ordinary/mixed
 * boundaries retain the existing layer-plane interpolation. Explicit native
 * sources own actual polar geometry; compatibility coefficients remain
 * independently readable. Polar phase meaning and principal-layer domain are
 * unchanged. Full cap-span ownership and apex G2 are not certified by this
 * regular chart.
 */
export namespace AutoMovieEngineLoftChain {
  /**
   * Whether an end of a chain closes in a pole.
   *
   * @param chain The chain.
   * @param end The end.
   * @returns Whether its own or its opposite pole stands at that end.
   */
  export function closed(
    chain: IAutoMovieLoftChain,
    end: "bottom" | "top",
  ): boolean {
    return chain.pole?.end === end || chain.opposite?.end === end;
  }

  /**
   * The station of a chain's end layer, mm.
   *
   * @param chain The chain.
   * @param end The end.
   * @returns The first layer's station at the bottom, the last's at the top.
   */
  export function station(
    chain: IAutoMovieLoftChain,
    end: "bottom" | "top",
  ): number {
    return chain.layers[end === "bottom" ? 0 : chain.layers.length - 1]!.y;
  }

  /**
   * Section coefficients at height y by the Hermite rule above.
   *
   * Heights outside the chain are refused rather than extrapolated, because a
   * chain's polynomial carries no shape evidence beyond its end layers.
   */
  export function coefficients(
    chain: IAutoMovieLoftChain,
    y: number,
  ): number[] {
    return loftChainSampling.coefficients(chain, y);
  }

  /**
   * Station derivative of the section coefficients at s, mm per mm.
   *
   * The derivative of the same Hermite rule; a region calibration that trims a
   * chain uses it to give the new end layer the slope of the original function,
   * so trimming changes no shape.
   */
  export function derivative(chain: IAutoMovieLoftChain, s: number): number[] {
    return loftChainSampling.derivative(chain, s);
  }

  /**
   * Indices `[lo, hi]` of the principal interval containing station s.
   *
   * Stations outside the chain are refused. The last interval also owns the top
   * layer itself.
   */
  export function bracket(
    chain: IAutoMovieLoftChain,
    s: number,
  ): [number, number] {
    return loftChainSampling.bracket(chain, s);
  }

  /**
   * Out-of-plane lift of every control point at station s, by the same Hermite
   * rule as the coefficients; null for a chain whose layers carry none, which
   * then lies in its section planes.
   */
  export function lift(chain: IAutoMovieLoftChain, s: number): number[] | null {
    return loftChainSampling.lift(chain, s);
  }

  /**
   * Frame of an unchanged actual-axis interval or its declared layer
   * interpolation. Different source owners at a continuation boundary use the
   * copied endpoint jets.
   */
  export function frame(
    chain: IAutoMovieLoftChain,
    s: number,
  ): IAutoMovieLoftSectionFrame {
    return loftChainSampling.frame(chain, s);
  }

  /** Central-axis point `[x, y, z]` in mm at station s: the section centroid. */
  export function axis(
    chain: IAutoMovieLoftChain,
    s: number,
  ): [number, number, number] {
    const [x, z]: [number, number] = center(chain, coefficients(chain, s));
    const f: IAutoMovieLoftSectionFrame = frame(chain, s);
    const p: [number, number, number] = AutoMovieEngineLoftFrame.place(f, x, z);

    // The mean lift over uniform phase is the control-value mean, as for
    // the in-plane centroid.
    const l: number[] | null = lift(chain, s);
    if (l === null) return p;
    const h: number =
      l.reduce((sum: number, v: number): number => sum + v, 0) / l.length;
    const n: [number, number, number] = AutoMovieEngineLoftFrame.normal(f);
    return [p[0] + h * n[0], p[1] + h * n[1], p[2] + h * n[2]];
  }

  /**
   * Evaluate a section of the chain's basis and its phase derivative.
   *
   * @param chain Chain whose basis and order the coefficients follow.
   * @param coefficients Section coefficients, as from {@link coefficients}.
   * @param t Phase in radians.
   * @returns `[x, z, dx/dt, dz/dt]` in the section plane, mm.
   */
  export function section(
    chain: IAutoMovieLoftChain,
    coefficients: readonly number[],
    t: number,
  ): [number, number, number, number] {
    return loftChainSampling.section(chain, coefficients, t);
  }

  /**
   * Mean `[x, z]` of a section over phase, a point of the central axis.
   *
   * The constant terms of a harmonic section; the control-point mean of a
   * spline section.
   */
  export function center(
    chain: IAutoMovieLoftChain,
    coefficients: readonly number[],
  ): [number, number] {
    if (chain.basis !== "spline")
      return [
        coefficients[0]!,
        coefficients[AutoMovieEngineHarmonicCurve.width(chain.order)]!,
      ];
    const n: number = chain.order;
    let x: number = 0;
    let z: number = 0;
    for (let i: number = 0; i < n; i++) {
      x += coefficients[i]!;
      z += coefficients[n + i]!;
    }
    return [x / n, z / n];
  }

  /**
   * Planar section coordinates of world points in the frame at station s.
   *
   * Used to give inherited ring vertices phases by the chain's own rule.
   */
  export function local(
    chain: IAutoMovieLoftChain,
    s: number,
    points: readonly (readonly [number, number, number])[],
  ): [number, number][] {
    const f: IAutoMovieLoftSectionFrame = frame(chain, s);
    return points.map(
      (p: readonly [number, number, number]): [number, number] =>
        AutoMovieEngineLoftFrame.local(f, p),
    );
  }

  /**
   * Ring of world points `[x, y, z]` at station s and the given phases.
   *
   * @param chain Chain to evaluate.
   * @param s Station within the chain; world height for horizontal layers.
   * @param phases Correspondence phases in radians.
   */
  export function ring(
    chain: IAutoMovieLoftChain,
    s: number,
    phases: readonly number[],
  ): [number, number, number][] {
    const point: (t: number) => [number, number, number] = sampler(chain, s);
    return phases.map((t: number): [number, number, number] => point(t));
  }

  /**
   * Prepare the existing value-only station sampler, including actual source
   * metadata.
   *
   * @param chain Immutable chain whose retained sources remain unchanged.
   * @param s Owned station in the principal interval or an explicitly retained
   *   original cap, mm.
   */
  export function sampler(
    chain: IAutoMovieLoftChain,
    s: number,
  ): (t: number) => [number, number, number] {
    return AutoMovieEngineLoftPoint.sampler(chain, s);
  }

  /** Prepare actual value and phase tangent without station-jet admission. */
  export function phaseSampler(
    chain: IAutoMovieLoftChain,
    s: number,
  ): IAutoMovieLoftChain.IPhaseSamplerResult {
    return AutoMovieEngineLoftPoint.phaseSampler(chain, s);
  }

  /**
   * One world point at station s and phase t, prepared and read at once: a
   * reader of many phases at one station takes {@link sampler} instead.
   *
   * @param chain Chain to evaluate.
   * @param s Regular station, mm.
   * @param t Phase in radians.
   */
  export function point(
    chain: IAutoMovieLoftChain,
    s: number,
    t: number,
  ): [number, number, number] {
    return AutoMovieEngineLoftPoint.point(chain, s, t);
  }
}
