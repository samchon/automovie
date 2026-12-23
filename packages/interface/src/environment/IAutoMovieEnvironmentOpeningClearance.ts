import type { IAutoMovieBuiltEnvironment } from "../architecture/IAutoMovieBuiltEnvironment";
import type { IAutoMovieStageSetPiece } from "../authoring/IAutoMovieStageSetPiece";
import type { IAutoMovieModel } from "../model/IAutoMovieModel";

/**
 * Inputs of the scene-wide opening clearance report.
 *
 * @todo Waits for the engine's one joint family with couplings between
 *   coordinates. Then those joints replace this type, and a named state is a
 *   set of joint values.
 */
export namespace IAutoMovieEnvironmentOpeningClearance {
  /**
   * The staged set of a composed environment and the buildings whose openings
   * sweep through it.
   *
   * Instance-set populations are not set pieces and are not measured.
   */
  export interface IProps {
    /** Every staged set piece; the findings do not depend on its order. */
    set: readonly IAutoMovieStageSetPiece[];

    /**
     * Runtime models by id; a piece's rest extent is its model's, and a piece
     * whose model has none is not measured.
     */
    models: readonly IAutoMovieModel[];

    /**
     * Composed building records in world placement, whose opening panels are
     * swept. The set pieces a building lowers itself to are skipped for its own
     * panels.
     */
    buildings: readonly IAutoMovieBuiltEnvironment[];
  }
}
