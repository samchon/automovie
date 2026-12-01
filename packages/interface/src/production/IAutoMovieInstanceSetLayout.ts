import type { IAutoMovieInstanceSetLayoutAlongRoute } from "./IAutoMovieInstanceSetLayoutAlongRoute";
import type { IAutoMovieInstanceSetLayoutExplicit } from "./IAutoMovieInstanceSetLayoutExplicit";
import type { IAutoMovieInstanceSetLayoutGrid } from "./IAutoMovieInstanceSetLayoutGrid";
import type { IAutoMovieInstanceSetLayoutLattice } from "./IAutoMovieInstanceSetLayoutLattice";
import type { IAutoMovieInstanceSetLayoutScatter } from "./IAutoMovieInstanceSetLayoutScatter";

/** Compact deterministic placement law for a general instance set. */
export type IAutoMovieInstanceSetLayout =
  | IAutoMovieInstanceSetLayoutGrid
  | IAutoMovieInstanceSetLayoutScatter
  | IAutoMovieInstanceSetLayoutAlongRoute
  | IAutoMovieInstanceSetLayoutLattice
  | IAutoMovieInstanceSetLayoutExplicit;

/** Named shapes of `IAutoMovieInstanceSetLayout`. */
export namespace IAutoMovieInstanceSetLayout {
  /**
   * The `spacing` of the `kind: "grid"` variant of
   * `IAutoMovieInstanceSetLayout`.
   */
  export interface IGridSpacing {
    /** Distance between adjacent local-X columns. */
    x: number;

    /** Distance between adjacent local-Z rows. */
    z: number;
  }
}
