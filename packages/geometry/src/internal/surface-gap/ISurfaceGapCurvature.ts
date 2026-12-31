import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfaceGapShares } from "./ISurfaceGapShares";

/**
 * How a convex solid is curved at its nearest place while one feature of it is the nearest.
 *
 * Curvatures are upper bounds of those of the solid, in one over metres. The surface at the distance `d` from
 * a place of the curvature `k` has `k / (1 + k d)`, and `1 / d` where `k` is `Infinity`.
 */
export interface ISurfaceGapCurvature {
  /**
   * `face` is flat, `edge` straight and `corner` a point, each grown by the radius of the solid. So a ball is a
   * corner, and the round part of a capsule an edge. `side` is the round side of a cylinder and `rim` the
   * circle around its cap.
   */
  readonly type: "face" | "edge" | "corner" | "side" | "rim";
  /** Share of the way before which this feature is certainly not the nearest. */
  readonly from: number;
  /** Share of the way behind which this feature is certainly not the nearest. */
  readonly to: number;
  /**
   * Shares between which it certainly is the only nearest one. `null` where that is certain nowhere, as for a
   * feature that only a centre beside the way can reach.
   */
  readonly sure: ISurfaceGapShares | null;
  /** Greatest curvature in any direction, 0 for a face and `Infinity` where the solid is sharp. */
  readonly across: number;
  /** Curvature square to the direction of `across`, 0 along an edge or a side. */
  readonly along: number;
  /**
   * Unit direction in which the solid goes on straight, in the frame that places it, to either side. `null` where both
   * curvatures are 0 or none has to be.
   */
  readonly axis: IAutoMovieVector3 | null;
  /** How much `along` changes over a metre of the way of the centre at most. It is 0 for all but a rim. */
  readonly change: number;
}
