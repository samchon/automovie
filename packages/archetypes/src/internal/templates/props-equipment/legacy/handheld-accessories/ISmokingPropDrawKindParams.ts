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
   * A lighter's model, or `specimen` for one of the author's own `length`,
   * `width`, `diameter` and `mass`. Absent, the seed draws a read model, or the
   * specimen where all four are stated.
   */
  model?: ISmokingPropDrawKindModels[K];

  /**
   * The model's id, unique in a scene; `smoking` when absent.
   */
  id?: string;
}
