import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { HandToolDrawKind } from "./HandToolDrawKind";
import type { IHandToolDrawKindModels } from "./IHandToolDrawKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface IHandToolDrawKindParams<K extends HandToolDrawKind> extends Partial<
  Record<HandToolDrawDimension, number>
> {
  readonly location?: IAutoMovieCompilerLocation;
  /** Selects the tool's measurement table, model admission and body. */
  kind: K;

  /** Catalogue choice for a table knife. Omit it to draw the model. */
  model?: IHandToolDrawKindModels[K];

  /** Scene object ID, defaulting to `tool`. */
  id?: string;
}
