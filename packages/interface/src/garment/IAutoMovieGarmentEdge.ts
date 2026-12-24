import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieGarmentNotch } from "./IAutoMovieGarmentNotch";

/** A directed stitch run. */
export interface IAutoMovieGarmentEdge {
  /** @minLength 1 */
  readonly id: string;
  /**
   * Polyline in metres including both endpoints.
   *
   * @minItems 2
   */
  readonly points: readonly IAutoMovieVector2[];
  /**
   * True when the inner points only sample one line or curve. A surface sewn at
   * a spacing then sets its own vertices along the polyline. Inner points are
   * corners otherwise, and each stays a vertex.
   */
  readonly sampled?: boolean;
  /**
   * Largest distance in metres between the drawn curve and the lines that join
   * `points`. Absent: the points are the whole drawing.
   *
   * @exclusiveMinimum 0
   */
  readonly sag?: number;
  /**
   * Outward cut offset in metres.
   *
   * @minimum 0
   */
  readonly allowance: number;
  /** @minLength 1 */
  readonly opening?: string;
  readonly notches?: readonly IAutoMovieGarmentNotch[];
  /** Stretches that nothing is sewn to any more, since the cut left out the opening there. Absent: none. */
  readonly loose?: readonly IAutoMovieGarmentEdge.ILoose[];
}
export namespace IAutoMovieGarmentEdge {
  /** A stretch of the edge that stays open. */
  export interface ILoose {
    /** Share of the arc length at which it starts. */
    readonly from: number;
    /** Share of the arc length at which it ends, after `from`. */
    readonly to: number;
    /** Piece and opening that were left out, as `piece.opening`. The rim bears this name here. */
    readonly opening: string;
  }
}
