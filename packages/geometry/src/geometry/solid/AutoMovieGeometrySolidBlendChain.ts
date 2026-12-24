import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { solidBlendChainOf } from "../../internal/solid-join/solidBlendChainOf";
import { solidBlendChainStrip } from "../../internal/solid-join/solidBlendChainStrip";
import type { IAutoMovieSolidBlendChain } from "./IAutoMovieSolidBlendChain";
import type { IAutoMovieSolidJoin } from "./IAutoMovieSolidJoin";

/**
 * A join's blend published as a lofted chain, so the skin, its normals, its
 * binding and its chart read the blend's vertices as they read any chain's, and
 * a later merge can take the blend as a host face.
 *
 * The blend is the quintic Hermite in its share `w` between the host's and the
 * part's ribbons (`AutoMovieGeometrySolidBlend`). A chain interval whose two
 * layers carry values, slopes and second derivatives is the same quintic
 * Hermite in station (`AutoMovieGeometryStationHermite`), so the blend is a chain
 * of two layers: the host's rail at station 0 and the part's at station `L`,
 * the columns' mean chord, with `s = w L`, each layer's slopes the ribbon's
 * cross derivative over `L` and its second derivatives the ribbon's second
 * cross derivative over `L^2`. Its rings are not planar, so each layer lies in
 * the world's level frame (`u = +X`, `v = +Z`, normal `+Y`) with its height as
 * the lift, carried by the same quintic rule
 * (`IAutoMovieLoftChain.ILayer.liftCurvatures`). In phase every quantity is the
 * periodic cubic B-spline through the columns at `count` uniform curve
 * parameters from the trace's seed, the chain's phase `t
 *
 * - Seed`.
 *
 * So at every column the chain is the blend exactly (to the B-spline
 * interpolation filter's rounding), including both ribbons' 2-jets, and between
 * columns it is the B-spline through them: its interpolated ribbons leave the
 * surfaces' tangent planes there by about `(spacing / R)^2 / 8`, the spacing
 * the columns' distance along a rail and `R` the surface's smaller radius of
 * curvature, so the column count is chosen from that bound.
 */
export namespace AutoMovieGeometrySolidBlendChain {
  /**
   * Publish a join's blend.
   *
   * @param name The blend chain's name, such as `blend.arm.left`.
   * @param join The join.
   * @param count Columns, a positive multiple of 4 of at least 8.
   * @returns The blend, or null for an unsupported count, failed column,
   *   unrepresentable positive chord or unusable orientation anchor.
   */
  export function of(
    name: string,
    join: IAutoMovieSolidJoin.IJoin,
    count: number,
  ): IAutoMovieSolidBlendChain.IBlend | null {
    return solidBlendChainOf(name, join, count);
  }

  /**
   * The strip between two ribbon rails as a two-layer chain: the quintic
   * Hermite in station from the start ribbons (station 0) to the end ribbons
   * (station `L`, the columns' mean chord), each field the periodic cubic
   * B-spline through the columns in phase, in the world's level frame with the
   * height as the lift; its outward sign from `outward`, the start rail's
   * outward normal at column 0. A join's blend ({@link of}) and a split's bands
   * (`constructionSplitRealize`) publish through it.
   *
   * A profiled strip (a port's `IAutoMovieConstructionBandProfile`) adds
   * interior layers: at a share `t` of the span, each column's point, cross
   * derivative and second cross derivative per unit share, so the strip is the
   * piecewise quintic Hermite through its rails and those cross sections, C2
   * across each, and its rails keep their own 2-jets.
   *
   * @param name The chain's name.
   * @param columns The ribbon pairs at uniform phases `2 pi k / n`, `n` a
   *   multiple of 4 of at least 8.
   * @param outward The start surface's outward normal at column 0.
   * @param inner Interior cross sections in increasing share `t` in `(0, 1)`,
   *   each with one jet per column; absent, none.
   * @returns The chain and its station span `L`, mm, or null for a nonpositive
   *   or nonfinite span or an unusable orientation anchor.
   */
  export function strip(
    name: string,
    columns: IAutoMovieSolidBlendChain.IStripColumns,
    outward: AutoMovieVector3Tuple,
    inner: IAutoMovieSolidBlendChain.IStripInner = [],
  ): IAutoMovieSolidBlendChain.IStripResult {
    return solidBlendChainStrip(name, columns, outward, inner);
  }
}
