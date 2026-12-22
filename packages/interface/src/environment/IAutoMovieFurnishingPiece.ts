import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieEnvironmentModelSource } from "./declaration/IAutoMovieEnvironmentModelSource";
import type { IAutoMovieFurnishingClearance } from "./IAutoMovieFurnishingClearance";
import type { IAutoMovieFurnishingRelation } from "./IAutoMovieFurnishingRelation";

/**
 * One individually placed piece of a furnished room: a model, how it is placed
 * and the floor it keeps clear.
 *
 * The environment compiler measures the model's rest box once and resolves
 * `place` and `clear` from it. A layout override of the piece's role replaces
 * `place` with the override's absolute position.
 */
export interface IAutoMovieFurnishingPiece {
  /**
   * Rigid model with its affordances, exposed as `<role>/<affordance id>`, or a
   * compiled or declared source.
   */
  readonly model: IAutoMovieModel | IAutoMovieEnvironmentModelSource;

  /** Wall, facing or absolute placement in the room frame. */
  readonly place: IAutoMovieFurnishingRelation;

  /** Floor rectangles reserved beside the piece's faces. Absent, it reserves none. */
  readonly clear?: readonly IAutoMovieFurnishingClearance[];
}
