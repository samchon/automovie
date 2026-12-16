import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieGarmentEdge } from "./IAutoMovieGarmentEdge";
import type { IAutoMovieGarmentDart } from "./IAutoMovieGarmentDart";

/** One material chart, in metres with local +Y up. */
export interface IAutoMovieGarmentPanel {
  /** @minLength 1 */
  readonly id: string;
  /** Nonzero warp direction. */
  readonly grain: IAutoMovieVector2;
  /**
   * Closed counterclockwise stitch line with matching endpoints.
   *
   * @minItems 1
   */
  readonly edges: readonly IAutoMovieGarmentEdge[];
  readonly darts?: readonly IAutoMovieGarmentDart[];
}
