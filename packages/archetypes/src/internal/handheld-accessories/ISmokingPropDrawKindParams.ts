import type { SmokingPropDrawKind } from "./SmokingPropDrawKind";
import type { SmokingPropDrawDimension } from "./SmokingPropDrawDimension";
import type { ISmokingPropDrawKindModels } from "./ISmokingPropDrawKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface ISmokingPropDrawKindParams<K extends SmokingPropDrawKind> extends Partial<
  Record<SmokingPropDrawDimension, number>
> {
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
