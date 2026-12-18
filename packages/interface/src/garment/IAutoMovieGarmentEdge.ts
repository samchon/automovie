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
   * Outward cut offset in metres.
   *
   * @minimum 0
   */
  readonly allowance: number;
  /** @minLength 1 */
  readonly opening?: string;
  readonly notches?: readonly IAutoMovieGarmentNotch[];
}
