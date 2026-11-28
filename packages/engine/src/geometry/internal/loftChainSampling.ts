import type {
  IAutoMovieLoftCapSource,
  IAutoMovieLoftChain,
  IAutoMovieLoftCoefficientSource,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { AutoMovieEngineHarmonicCurve } from "../AutoMovieEngineHarmonicCurve";
import { AutoMovieEngineLoftCapSource } from "../AutoMovieEngineLoftCapSource";
import { AutoMovieEngineLoftCoefficientSource } from "../AutoMovieEngineLoftCoefficientSource";
import { AutoMovieEngineLoftFrameSource } from "../AutoMovieEngineLoftFrameSource";
import { AutoMovieEngineSplineCurve } from "../AutoMovieEngineSplineCurve";
import { AutoMovieEngineStationHermite } from "../AutoMovieEngineStationHermite";

export namespace loftChainSampling {
  export function coefficients(
    chain: IAutoMovieLoftChain,
    y: number,
  ): number[] {
    return hermite(chain, y, false);
  }

  export function derivative(chain: IAutoMovieLoftChain, s: number): number[] {
    return hermite(chain, s, true);
  }

  export function bracket(
    chain: IAutoMovieLoftChain,
    s: number,
  ): [number, number] {
    const layers: readonly IAutoMovieLoftChain.ILayer[] = chain.layers;
    const bottom: number = layers[0]!.y;
    const top: number = layers[layers.length - 1]!.y;
    if (s < bottom - 1e-9 || s > top + 1e-9)
      throw new Error(`Station ${s} is outside chain ${chain.name}`);

    // Binary search over the sorted layer stations.
    let lo: number = 0;
    let hi: number = layers.length - 1;
    while (hi - lo > 1) {
      const mid: number = (lo + hi) >> 1;
      if (layers[mid]!.y <= s) lo = mid;
      else hi = mid;
    }
    return [lo, hi];
  }

  export function lift(chain: IAutoMovieLoftChain, s: number): number[] | null {
    if (
      !chain.layers.some(
        (l: IAutoMovieLoftChain.ILayer): boolean => l.lift !== undefined,
      )
    )
      return null;
    return hermite(chain, s, false, liftArrays);
  }

  export function frame(
    chain: IAutoMovieLoftChain,
    s: number,
  ): IAutoMovieLoftSectionFrame {
    const cap: IAutoMovieLoftCapSource.ISource | null =
      AutoMovieEngineLoftCapSource.at(chain, s);
    if (cap !== null) return cap.axis.at(s);
    const [lo, hi]: [number, number] = bracket(chain, s);
    return AutoMovieEngineLoftFrameSource.frame(chain, s, lo, hi);
  }

  export function section(
    chain: IAutoMovieLoftChain,
    coefficients: readonly number[],
    t: number,
  ): [number, number, number, number] {
    return chain.basis === "spline"
      ? AutoMovieEngineSplineCurve.evaluate(coefficients, chain.order, t)
      : AutoMovieEngineHarmonicCurve.evaluate(coefficients, chain.order, t);
  }

  /*
   * Accessor of one Hermite-interpolated array of a layer: values and station
   * slopes.
   */
  type Pick = (
    layer: IAutoMovieLoftChain.ILayer,
  ) => [readonly number[], readonly number[]];

  /*
   * Values and slopes of a layer's section coefficients.
   */
  function sectionArrays(
    layer: IAutoMovieLoftChain.ILayer,
  ): [readonly number[], readonly number[]] {
    return [layer.coefficients, layer.slopes];
  }

  /*
   * Values and slopes of a layer's lift, zero where the layer has none.
   */
  function liftArrays(
    layer: IAutoMovieLoftChain.ILayer,
  ): [readonly number[], readonly number[]] {
    if (layer.lift !== undefined) return [layer.lift, layer.liftSlopes!];
    const zero: number[] = new Array<number>(
      layer.coefficients.length / 2,
    ).fill(0);
    return [zero, zero];
  }

  /*
   * Hermite coefficients (or their station derivative) at s.
   */
  function hermite(
    chain: IAutoMovieLoftChain,
    y: number,
    differentiate: boolean,
    pick: Pick = sectionArrays,
  ): number[] {
    const layers: readonly IAutoMovieLoftChain.ILayer[] = chain.layers;
    const [lo, hi]: [number, number] = bracket(chain, y);
    if (pick === sectionArrays) {
      const source: IAutoMovieLoftCoefficientSource.IControls | null =
        AutoMovieEngineLoftCoefficientSource.controls(chain, y);
      if (source !== null)
        return AutoMovieEngineStationHermite.combine(
          source.a,
          source.b,
          AutoMovieEngineLoftCoefficientSource.weights(
            source,
            differentiate ? 1 : 0,
          ),
        );
    }

    const [av, am]: [readonly number[], readonly number[]] = pick(layers[lo]!);
    const [bv, bm]: [readonly number[], readonly number[]] = pick(layers[hi]!);
    const a: IAutoMovieLoftChain.ILayer = layers[lo]!;
    const b: IAutoMovieLoftChain.ILayer = layers[hi]!;
    const H: number = b.y - a.y;
    const u: number = Math.min(1, Math.max(0, (y - a.y) / H));

    // Layers that carry second derivatives (a feature chain expanded with
    // its jets) take the quintic rule; the cubic below stays as it was.
    const ac: number[] | undefined =
      pick === sectionArrays ? a.curvatures : a.liftCurvatures;
    const bc: number[] | undefined =
      pick === sectionArrays ? b.curvatures : b.liftCurvatures;
    if (ac !== undefined && bc !== undefined)
      return AutoMovieEngineStationHermite.combine(
        { value: av, slope: am, curvature: ac },
        { value: bv, slope: bm, curvature: bc },
        AutoMovieEngineStationHermite.weights(
          u,
          H,
          differentiate ? 1 : 0,
          true,
        ),
      );

    // Cubic Hermite basis on the unit interval, or its derivative divided by
    // H, which converts d/du back to d/ds.
    const h00: number = differentiate
      ? (6 * u ** 2 - 6 * u) / H
      : 2 * u ** 3 - 3 * u ** 2 + 1;
    const h10: number = differentiate
      ? (3 * u ** 2 - 4 * u + 1) / H
      : u ** 3 - 2 * u ** 2 + u;
    const h01: number = differentiate
      ? (-6 * u ** 2 + 6 * u) / H
      : -2 * u ** 3 + 3 * u ** 2;
    const h11: number = differentiate
      ? (3 * u ** 2 - 2 * u) / H
      : u ** 3 - u ** 2;

    // Slopes are per mm of height; H converts them to the unit parameter.
    return av.map(
      (c: number, k: number): number =>
        h00 * c + h10 * H * am[k]! + h01 * bv[k]! + h11 * H * bm[k]!,
    );
  }
}
