import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import type { ILongImplementDrawKindModels } from "./ILongImplementDrawKindModels";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";

/** One kind's parameters, offering only the models that kind reads. */
export interface ILongImplementDrawKindParams<K extends LongImplementDrawKind> extends Partial<
  Record<LongImplementDrawDimension, number>
> {
  readonly location?: IAutoMovieCompilerLocation;
  /**
   * Which tool.
   */
  kind: K;

  /**
   * A fishing rod's model; drawn from the seed when absent.
   */
  model?: ILongImplementDrawKindModels[K];

  /**
   * The model's id, unique in a scene; `longTool` when absent.
   */
  id?: string;
}
