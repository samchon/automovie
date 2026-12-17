import type { IAutoMovieCompiledModel } from "@automovie/interface";

import type { IModelBody } from "./IModelBody";
import type { IModelContext } from "./IModelContext";

/** A compiled model with what an enclosing model reads of it. */
export interface IModelCompilation {
  /** The model. */
  readonly model: IAutoMovieCompiledModel;

  /** Its placed parts and lines. */
  readonly context: IModelContext;

  /** The mass of each published part that has any. */
  readonly bodies: readonly IModelBody[];
}
