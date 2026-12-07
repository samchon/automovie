import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";

/**
 * The displayed parts and placement a flown ride shows at one second.
 */
export interface IEquineObstacleSample {
  /**
   * Model-space parts.
   */
  parts: readonly IAutoMovieModelPart[];
  /**
   * Admitted solids with the same geometry identity as the displayed parts.
   */
  cells?: AutoMovieArchetypeConvexCell.Table;
  /**
   * The root's world placement.
   */
  placement: IAutoMovieTransform;
}
