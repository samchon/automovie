import type { IAutoMovieModel } from "../../model/IAutoMovieModel";

/** A model that is already built, such as an archetype or an imported file. */
export interface IAutoMovieEnvironmentModelSourceCompiled {
  /** Discriminator. */
  type: "compiled";

  /**
   * The model. Placements of the same object share it, and its `id` is replaced
   * by the entry's.
   */
  model: IAutoMovieModel;
}
