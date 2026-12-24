
import { solidMeshLoopAligned } from "../../internal/solid-mesh/solidMeshLoopAligned";
import { solidMeshLoopArc } from "../../internal/solid-mesh/solidMeshLoopArc";
import { solidMeshLoopKeeps } from "../../internal/solid-mesh/solidMeshLoopKeeps";
import { solidMeshLoopNearest } from "../../internal/solid-mesh/solidMeshLoopNearest";
import { solidMeshLoopPrepare } from "../../internal/solid-mesh/solidMeshLoopPrepare";
import type { IAutoMovieSolidMeshLoop } from "./IAutoMovieSolidMeshLoop";
import type { IAutoMovieSolidMesh } from "./IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

/**
 * The trim-loop readings of a face's tessellation
 * (`AutoMovieCoreSolidMesh.face`): which grid vertices a loop keeps with a
 * local metric margin, how chart-distance scores rank drawn-cell cycles, and
 * the polyline-chord parameter and heuristic alignment the zipper
 * uses for stitching.
 */
export namespace AutoMovieGeometrySolidMeshLoop {
  /**
   * Whether a grid vertex lies on a loop's kept side, at least `margin` mm from
   * it.
   *
   * @param loop The loop.
   * @param u The vertex's station.
   * @param v The vertex's phase.
   * @param jet The surface's jet there, for the metric.
   * @param margin The least distance from the loop, mm.
   * @param period The face's phase period, or undefined.
   * @returns True when the vertex is kept at the margin.
   */
  export function keeps(
    loop: IAutoMovieSolidMesh.ILoop,
    u: number,
    v: number,
    jet: IAutoMovieSolidSurface.IJet,
    margin: number,
    period: number | undefined,
  ): boolean {
    return solidMeshLoopKeeps(loop, u, v, jet, margin, period);
  }

  /**
   * Compile the same classification for one synchronous face's unchanged
   * inputs. Each loop's chart, kept-side predicate, segment differences and
   * chart box are prepared once here; a nonpositive period keeps the original
   * live walk.
   */
  export function prepare(
    loops: readonly IAutoMovieSolidMesh.ILoop[],
    period: number | undefined,
  ): IAutoMovieSolidMeshLoop.Classifier {
    return solidMeshLoopPrepare(loops, period);
  }

  /**
   * The mean chart distance from a cycle's points to a loop, for matching a
   * drawn-cell cycle to its loop.
   *
   * @param loop The loop.
   * @param points The cycle's chart points, at least one.
   * @param period The face's phase period, or undefined.
   * @returns The mean distance. Coordinates use their raw chart units, so this
   *   ranking is not a world-distance or topology certificate. No loop segments
   *   gives infinite distance.
   */
  export function nearest(
    loop: IAutoMovieSolidMesh.ILoop,
    points: readonly [number, number][],
    period: number | undefined,
  ): number {
    return solidMeshLoopNearest(loop, points, period);
  }

  /**
   * The zipper's parameter of a closed vertex sequence: its cumulative length
   * between its points from its first, over its whole length, times a turn.
   * Arclength holds for any simple cycle a clip leaves, where an angle about a
   * centre turns back on a cycle that is not star-shaped.
   *
   * @param mesh The mesh holding the vertices.
   * @param ids The sequence's vertices.
   * @returns Each vertex's parameter, radians from 0. The sequence must be
   *   nonempty with valid mesh indices. This is closed polyline chord length,
   *   not smooth-surface arclength. A total that does not compare above zero
   *   takes the all-zero branch; positive infinity still enters normalization
   *   and is not validated here.
   */
  export function arc(
    mesh: IAutoMovieSolidMesh.IMesh,
    ids: readonly number[],
  ): number[] {
    return solidMeshLoopArc(mesh, ids);
  }

  /**
   * A drawn-cell cycle turned and started to run with a loop: started at its
   * vertex nearest the loop's first, and turned the way whose point a quarter
   * of its length on lies nearer the loop's point a quarter on.
   *
   * @param mesh The mesh holding the vertices.
   * @param loop The loop's vertices.
   * @param cycle The cycle's vertices.
   * @returns The cycle, started and turned to run with the loop. Both sequences
   *   must be nonempty with valid mesh indices. The quarter observation is the
   *   first existing vertex at or beyond a quarter turn, falling back to the
   *   first vertex if none reaches it; it is not an interpolated quarter point
   *   or proof of boundary correspondence.
   */
  export function aligned(
    mesh: IAutoMovieSolidMesh.IMesh,
    loop: readonly number[],
    cycle: readonly number[],
  ): number[] {
    return solidMeshLoopAligned(mesh, loop, cycle);
  }
}
