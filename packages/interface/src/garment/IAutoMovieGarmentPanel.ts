import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieGarmentDart } from "./IAutoMovieGarmentDart";
import type { IAutoMovieGarmentEdge } from "./IAutoMovieGarmentEdge";
import type { IAutoMovieGarmentFabric } from "./IAutoMovieGarmentFabric";
import type { IAutoMovieGarmentInnerDart } from "./IAutoMovieGarmentInnerDart";
import type { IAutoMovieGarmentPanelOpening } from "./IAutoMovieGarmentPanelOpening";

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
  /** Darts that reach no edge. */
  readonly innerDarts?: readonly IAutoMovieGarmentInnerDart[];
  /** Openings that reach no edge. */
  readonly openings?: readonly IAutoMovieGarmentPanelOpening[];
  /**
   * Largest distance between neighbouring vertices of this panel, as the
   * declaration states it for its piece. Absent: that of the garment.
   */
  readonly spacing?: number;

  /** Cloths that lie on each other throughout this panel, as declared for its piece. Absent: one. */
  readonly plies?: number;

  /** The cloth that this panel is cut from, as declared for its piece. Absent: that of the garment. */
  readonly fabric?: IAutoMovieGarmentFabric;
}
