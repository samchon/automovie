import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftContract,
  IAutoMovieLoftSectionFrame,
  IAutoMovieSeamStation,
} from "@automovie/interface";

import { AutoMovieEngineLoftContract } from "./AutoMovieEngineLoftContract";
import { AutoMovieEngineLoftFrameSource } from "./AutoMovieEngineLoftFrameSource";
import { AutoMovieEngineLoftSectionConnect } from "./AutoMovieEngineLoftSectionConnect";
import { AutoMovieEngineLoftSectionSource } from "./AutoMovieEngineLoftSectionSource";
import { loftSeamSpline } from "./internal/loftSeamSpline";

/**
 * The station rule along a chain and the copy of a shared layer (rule J3).
 *
 * Ordinary chain coefficients follow the natural cubic spline through their
 * values at the layers: among all twice-differentiable functions through them,
 * the one of least `integral f''^2`, continuous in its second derivative at
 * every layer. Each layer carries the spline's first and second derivatives as
 * its `slopes` and `curvatures`, so its intervals take the quintic Hermite
 * rule, which reproduces the spline's cubic exactly and is C2 at every layer
 * whatever the derivatives a layer carries. Three-point slopes, as
 * `AutoMovieHumanHorizontalChain.build` gives, leave the cubic spans meeting at
 * a corner in curvature, a line at every layer. Native scalar compatibility
 * rows, explicit pole-coordinate coefficients, complete endpoint owners and
 * actual-axis frame data keep their producer's station jets instead. Their
 * source records remain part of the chain's geometry and must remain immutable
 * with the principal values.
 *
 * A layer shared with another chain is the owner's: the neighbour copies the
 * owner's layer and its derivatives, signed into its own station direction
 * ({@link copy}), and keeps them through the solve.
 */
export namespace AutoMovieEngineSeamStation {
  /**
   * Second derivatives of the natural cubic spline through values at stations,
   * for every column at once (the tridiagonal system of continuous first
   * derivatives with zero second derivatives at both ends, solved by the Thomas
   * algorithm).
   *
   * @param t Strictly increasing stations, at least two.
   * @param values Values per station.
   * @returns Second derivatives per station.
   */
  export function curvatures(
    t: readonly number[],
    values: readonly (readonly number[])[],
  ): number[][] {
    return loftSeamSpline.curvatures(t, values);
  }

  /**
   * First derivatives of the natural cubic spline at its stations, from its
   * second derivatives `M`: the derivative of the interval to the right of a
   * station, or of the last interval at the last station.
   *
   * @param t Strictly increasing stations, at least two.
   * @param values Values per station.
   * @param M Second derivatives from {@link curvatures}.
   */
  export function slopes(
    t: readonly number[],
    values: readonly (readonly number[])[],
    M: readonly (readonly number[])[] = curvatures(t, values),
  ): number[][] {
    return loftSeamSpline.slopes(t, values, M);
  }

  /**
   * The copy of an owner's layer for a neighbour that shares it.
   *
   * A neighbour whose station runs the same way as the owner's at the ring (the
   * owner's top is its bottom) takes `factor` 1; one that runs the other way
   * (both chains end there, or both start) takes -1, which flips every first
   * derivative and leaves the second ones.
   *
   * @param owner The owner's layer, carrying its jets (curvatures and plane
   *   slopes).
   * @param factor Station direction of the neighbour relative to the owner, 1
   *   or -1.
   */
  export function copy(
    owner: IAutoMovieLoftChain.ILayer,
    factor: number,
  ): IAutoMovieSeamStation.ICopy {
    if (owner.curvatures === undefined || owner.frameSlopes === undefined)
      throw new Error("A shared layer's owner carries no jets");
    return {
      coefficients: [...owner.coefficients],
      plane: flat(owner.frame ?? horizontal(owner.y)),
      slopes: owner.slopes.map((v: number): number => v * factor),
      curvatures: owner.curvatures.map(
        (v: number): number => v * factor * factor,
      ),
      frameSlopes: flat(owner.frameSlopes).map(
        (v: number): number => v * factor,
      ),
      frameCurvatures: flat(owner.frameCurvatures!).map(
        (v: number): number => v * factor * factor,
      ),
    };
  }

  /**
   * A chain made C2 along its stations by the natural spline of every
   * coefficient, its lift and, when every layer is framed, its plane.
   *
   * Layers named in `keep` are shared with an owner and keep the slopes and
   * curvatures they carry (their copies); their values enter the spline like
   * any other layer's. The section, plane and lift values are unchanged, so
   * every principal section stays where it was; only the shape between layers
   * becomes the spline's.
   *
   * @param chain Chain to solve; not modified.
   * @param keep Indices of layers whose derivatives are owned elsewhere.
   * @returns A copy whose layers carry slopes and curvatures (and plane jets
   *   when framed).
   */
  export function continuous(
    chain: IAutoMovieLoftChain,
    keep: readonly number[] = [],
  ): IAutoMovieLoftChain {
    const rows: readonly IAutoMovieLoftChain.ILayer[] = chain.layers;
    const t: IAutoMovieLoftContract.IStations =
      AutoMovieEngineLoftContract.stations(
        chain.name,
        rows.map((l: IAutoMovieLoftChain.ILayer): number => l.y),
        AutoMovieEngineLoftContract.splineGap(
          rows.map((l: IAutoMovieLoftChain.ILayer): number => l.y),
        ),
      );
    const kept: Set<number> = new Set(keep);
    for (let q: number = 0; q + 1 < rows.length; q++)
      AutoMovieEngineLoftSectionSource.validate(chain, q, q + 1);
    const native: boolean = chain.nativeSource !== undefined;
    const coefficientSources: boolean =
      native ||
      rows.every(
        (l: IAutoMovieLoftChain.ILayer): boolean =>
          l.coefficientSource !== undefined,
      );
    const values: number[][] = coefficientSources
      ? []
      : rows.map((l: IAutoMovieLoftChain.ILayer): number[] => [
          ...l.coefficients,
        ]);
    const cM: number[][] = coefficientSources ? [] : curvatures(t, values);
    const cS: number[][] = coefficientSources ? [] : slopes(t, values, cM);

    // A lift absent on a layer is zero there, as the chain reads it.
    const lifted: boolean = rows.some(
      (l: IAutoMovieLoftChain.ILayer): boolean => l.lift !== undefined,
    );
    const lifts: number[][] = rows.map(
      (l: IAutoMovieLoftChain.ILayer): number[] =>
        l.lift !== undefined
          ? [...l.lift]
          : new Array<number>(l.coefficients.length / 2).fill(0),
    );
    const lS: number[][] = lifted ? slopes(t, lifts) : [];

    // Planes move by the spline only when every layer states its plane.
    const framed: boolean = rows.every(
      (l: IAutoMovieLoftChain.ILayer): boolean => l.frame !== undefined,
    );
    const planeSpline: boolean =
      framed &&
      rows.some(
        (l: IAutoMovieLoftChain.ILayer): boolean => l.frameSource === undefined,
      );
    const planes: number[][] = planeSpline
      ? rows.map((l: IAutoMovieLoftChain.ILayer): number[] => flat(l.frame!))
      : [];
    const pM: number[][] = planeSpline ? curvatures(t, planes) : [];
    const pS: number[][] = planeSpline ? slopes(t, planes, pM) : [];

    return AutoMovieEngineLoftSectionConnect.finish({
      ...chain,
      layers: rows.map(
        (
          l: IAutoMovieLoftChain.ILayer,
          k: number,
        ): IAutoMovieLoftChain.ILayer => {
          AutoMovieEngineLoftFrameSource.validate(l);
          if (kept.has(k) || l.sectionSource !== undefined) {
            if (l.curvatures === undefined && l.sectionSource === undefined)
              throw new Error(
                `Kept layer ${k} of ${chain.name} carries no curvatures`,
              );
            return l;
          }
          const coefficientSlopes: number[] =
            !native && l.coefficientSource === undefined ? cS[k]! : l.slopes;
          const coefficientCurvatures: number[] | undefined =
            !native && l.coefficientSource === undefined
              ? cM[k]!
              : l.curvatures;
          if (coefficientCurvatures === undefined && !native)
            throw new Error(
              "A retained coefficient source carries no station curvatures",
            );
          AutoMovieEngineLoftContract.jet(
            chain.name + " layer " + k + " slopes",
            coefficientSlopes,
            AutoMovieEngineLoftContract.FINITE,
          );
          if (coefficientCurvatures !== undefined)
            AutoMovieEngineLoftContract.jet(
              chain.name + " layer " + k + " curvatures",
              coefficientCurvatures,
              AutoMovieEngineLoftContract.FINITE,
            );
          return {
            ...l,
            slopes: coefficientSlopes,
            curvatures: coefficientCurvatures,
            ...(lifted ? { lift: lifts[k]!, liftSlopes: lS[k]! } : {}),
            ...(planeSpline && l.frameSource === undefined
              ? { frameSlopes: unflat(pS[k]!), frameCurvatures: unflat(pM[k]!) }
              : {}),
          };
        },
      ),
    });
  }

  /** Copy a plane or plane-derivative record to nine numbers `[origin, u, v]`. */
  export function flat(f: IAutoMovieLoftSectionFrame): number[] {
    return [...f.origin, ...f.u, ...f.v];
  }

  /**
   * Copy nine `[origin, u, v]` components into a frame-shaped record,
   * preserving axes as given.
   */
  export function unflat(x: readonly number[]): IAutoMovieLoftSectionFrame {
    return {
      origin: [x[0]!, x[1]!, x[2]!],
      u: [x[3]!, x[4]!, x[5]!],
      v: [x[6]!, x[7]!, x[8]!],
    };
  }
}

/*
 * Horizontal plane at a station, the default of an unframed layer.
 */
function horizontal(y: number): IAutoMovieLoftSectionFrame {
  return { origin: [0, y, 0], u: [1, 0, 0], v: [0, 0, 1] };
}
