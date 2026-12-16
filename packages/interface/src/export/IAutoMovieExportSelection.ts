import type { IAutoMovieExportEvaluation } from "./IAutoMovieExportEvaluation";
import type { IAutoMovieExportOptions } from "./IAutoMovieExportOptions";

/** Placed models with independent transforms, even when they share geometry. */
export interface IAutoMovieExportSelection extends IAutoMovieExportOptions {
  /** Subject kind. */
  readonly type: "selection";

  /** Staged scene ID. */
  readonly scene: string;

  /**
   * Distinct placements in delivery order.
   *
   * @minItems 1
   */
  readonly placements: readonly IAutoMovieExportSelection.IPlacement[];

  /** Scene-local playback. */
  readonly evaluation: IAutoMovieExportEvaluation;
}

export namespace IAutoMovieExportSelection {
  /** A placement and its requested geometry. Keep transform dependencies. */
  export interface IPlacement {
    /** Placement ID in the selected scene. */
    readonly id: string;

    /**
     * Distinct part IDs in that placement's model, or null for all parts.
     *
     * @minItems 1
     */
    readonly parts: readonly string[] | null;
  }
}
