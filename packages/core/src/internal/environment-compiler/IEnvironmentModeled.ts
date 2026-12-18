import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { IEnvironmentModel } from "./IEnvironmentModel";

/** A model source once read: the model, or the findings that refuse it. */
export interface IEnvironmentModeled {
  /** The model, or `null` when it was refused. */
  readonly model: IEnvironmentModel | null;

  /** The findings on its declaration. */
  readonly errors: readonly IAutoMovieArchetypeError[];
}
