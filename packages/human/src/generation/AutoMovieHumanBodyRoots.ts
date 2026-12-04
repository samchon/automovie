import type {
  IAutoMovieHumanBodyRoots,
  IAutoMovieHumanLoftApertureConstruction,
  IAutoMovieHumanLoftMesh,
  IAutoMovieHumanSurfaceAppendage,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import * as implementation from "../internal/root-attachment/humanBodyRoots";
import type { V } from "../internal/root-attachment/humanBodyRoots";

/**
 * Root loops on a chain's chart and the transition strips that join an
 * appendage to them.
 *
 * A root loop is a closed curve `(s(u), t(u))` in a base chain's chart. The
 * base is lofted with every cell touching the loop's inside left out; the
 * hole's edge of grid vertices and the loop itself are joined by a zipper,
 * so the base surface runs up to the loop. Between the loop and the
 * appendage's end ring runs the strip of `AutoMovieHumanBodyStrip`, which
 * meets both with their positions, tangent planes and curvatures (G2);
 * this module samples it in rings and zips its base edge to the hole.
 */
export namespace AutoMovieHumanBodyRoots {
  /**
   * Chart point and derivative of a root loop at loop parameter u; with a
   * winding, the phase turns once with u round the base's cap pole.
   */
  export function point(
    root: readonly number[],
    u: number,
    winding: number | undefined = undefined,
  ): IAutoMovieHumanBodyRoots.PointResult {
    return implementation.point(root, u, winding);
  }

  /** The loop sampled at n uniform parameters, `[s, t]` per sample. */
  export function polygon(
    root: readonly number[],
    n: number,
    winding: number | undefined = undefined,
  ): IAutoMovieHumanBodyRoots.PolygonResult {
    return implementation.polygon(root, n, winding);
  }

  /**
   * Whether a chart point lies beyond a loop winding round the cap pole,
   * toward the pole (`toward` +1 for a top pole, -1 for a bottom one): its
   * station past the loop's station at its phase, interpolated between the
   * loop's samples ordered by phase.
   */
  export function beyond(
    loop: IAutoMovieHumanBodyRoots.BeyondLoop,
    s: number,
    t: number,
    toward: number,
  ): boolean {
    return implementation.beyond(loop, s, t, toward);
  }

  /** A winding loop's station at a phase, between its samples ordered by phase. */
  export function station(
    loop: IAutoMovieHumanBodyRoots.StationLoop,
    t: number,
  ): number {
    return implementation.station(loop, t);
  }

  /** Order a winding loop once for its station reads. */
  export function prepareStation(
    loop: IAutoMovieHumanBodyRoots.StationLoop,
  ): (t: number) => number {
    return implementation.prepareStation(loop);
  }

  /**
   * Whether a chart point lies inside a loop polygon. The point's phase is
   * taken on the branch nearest the loop's mean phase.
   */
  export function inside(
    loop: IAutoMovieHumanBodyRoots.InsideLoop,
    s: number,
    t: number,
  ): boolean {
    return implementation.inside(loop, s, t);
  }

  /** Bind a root loop's phase centre and station range for cell queries. */
  export function prepareInside(
    loop: IAutoMovieHumanBodyRoots.InsideLoop,
  ): (s: number, t: number) => boolean {
    return implementation.prepareInside(loop);
  }

  /**
   * Join an appendage to its base: the strip from the appendage's end ring
   * to the root loop, and the zipper from the loop to the base's hole.
   *
   * @param mesh Mesh buffers to grow.
   * @param coordinates Loft coordinates to grow, `[chain, station, phase]`
   *   per new vertex.
   * @param base Base chain.
   * @param baseIndex Index of the base chain in the calibration.
   * @param appendage Appendage chain.
   * @param root Root description.
   * @param ring The appendage's end ring vertices, in phase order.
   * @param phases Phase of each end ring vertex.
   * @param hole The base's hole edge, a closed vertex loop of grid vertices.
   * @param holeCharts Chart point `[s, t]` of each hole vertex.
   */
  export function join(
    mesh: IAutoMovieHumanLoftMesh.IContext,
    coordinates: number[],
    base: IAutoMovieLoftChain,
    baseIndex: number,
    appendage: IAutoMovieLoftChain,
    root: IAutoMovieHumanSurfaceAppendage,
    ring: readonly number[],
    phases: readonly number[],
    hole: readonly number[],
    holeCharts: IAutoMovieHumanBodyRoots.JoinHoleCharts,
  ): void {
    return implementation.join(
      mesh,
      coordinates,
      base,
      baseIndex,
      appendage,
      root,
      ring,
      phases,
      hole,
      holeCharts,
    );
  }

  /**
   * Chart points of a chain whose surface points project along an
   * opening's forward axis onto each point of its projected outline: the
   * opening's trim loop on that chain. Each point solves the 2 by 2 system
   * of the projection by Newton's method from its neighbour's solution;
   * the first starts from the nearest forward-facing sample of the chain
   * within the margin's height range.
   *
   * @param chain Base chain.
   * @param outline Projected outline of the opening.
   * @param heights World height range of the opening's margin, mm.
   * @returns `[station, phase]` per outline point.
   */
  export function trim(
    chain: IAutoMovieLoftChain,
    outline: IAutoMovieHumanLoftApertureConstruction.IOutline,
    heights: IAutoMovieHumanBodyRoots.TrimHeights,
  ): IAutoMovieHumanBodyRoots.TrimResult {
    return implementation.trim(chain, outline, heights);
  }

  /** {@link seam}, for openings. */
  export function zip(
    mesh: IAutoMovieHumanLoftMesh.IContext,
    inner: readonly number[],
    innerCharts: readonly [number, number][],
    outer: readonly number[],
    outerCharts: readonly [number, number][],
    period?: number,
  ): void {
    return implementation.zip(
      mesh,
      inner,
      innerCharts,
      outer,
      outerCharts,
      period,
    );
  }

  /** {@link oriented}, for openings. */
  export function orient(
    mesh: IAutoMovieHumanLoftMesh.IContext,
    reference: V,
    emit: () => void,
  ): void {
    return implementation.orient(mesh, reference, emit);
  }

  /** Outward unit normal of a chain at a chart point. */
  export function outward(chain: IAutoMovieLoftChain, s: number, t: number): V {
    return implementation.outward(chain, s, t);
  }
}
