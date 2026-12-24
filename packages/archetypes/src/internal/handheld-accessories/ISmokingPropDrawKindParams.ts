import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import type { ISmokingPropDrawKindModels } from "./ISmokingPropDrawKindModels";
import type { SmokingPropDrawDimension } from "./SmokingPropDrawDimension";
import type { SmokingPropDrawKind } from "./SmokingPropDrawKind";

/** One kind's parameters, offering only the models that kind reads. */
export interface ISmokingPropDrawKindParams<K extends SmokingPropDrawKind> extends Partial<
  Record<SmokingPropDrawDimension, number>
> {
  /** Authoring source location. */
  location?: IAutoMovieCompilerLocation;

  /**
   * Which thing.
   */
  kind: K;

  /**
   * A lighter's model; drawn from the seed when absent.
   */
  model?: ISmokingPropDrawKindModels[K];

  /**
   * The model's id, unique in a scene; `smoking` when absent.
   */
  id?: string;
}
