import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfaceGapTurnChange } from "./ISurfaceGapTurnChange";
import type { ISurfaceGapTurnSpan } from "./ISurfaceGapTurnSpan";

/**
 * How the nearest normal of a surface turns along the way of a ball.
 *
 * All angles and lengths are bounds, rounded to the safe side. All but `normal` hold for each centre that lies
 * beside the straight way by no more than was asked. All but `ground` are those of the triangles or the
 * convex parts themselves.
 */
export interface ISurfaceGapTurn {
  /**
   * Unit normal at the begin of the straight way, from the surface to the centre of the ball, in the frame
   * that places the surface. Where several places are as near there, it is that of the place which
   * stays the nearest behind the begin. `null` where that centre lies on the surface.
   */
  readonly normal: IAutoMovieVector3 | null;
  /**
   * Radians by which a nearest normal anywhere on the whole way differs from `normal` at most. It
   * counts every place that can be as near, at the begin too. Two normals of the way differ by at most
   * twice as much.
   */
  readonly turn: number;
  /**
   * Radians by which a nearest normal of the ground that the triangles stand for differs from `normal` at most.
   *
   * It is `turn` where they stand for nothing else. Over a height grid with an inside it follows from the
   * climb of its cells, and over any other rule only from how far the ground lies beside its triangles.
   * `null` where nothing is proved, as where the centre can come as near as the ground lies beside them.
   */
  readonly ground: number | null;
  /** The first part of the way on which one feature alone is the nearest. */
  readonly alone: ISurfaceGapTurnSpan;
  /** What ends that part, or `null` where it reaches the end of the way. */
  readonly change: ISurfaceGapTurnChange | null;
  /** Metres that the centre keeps from the triangles or the parts at least. */
  readonly least: number;
  /** Metres that the centre is away from them at most. */
  readonly most: number;
}
