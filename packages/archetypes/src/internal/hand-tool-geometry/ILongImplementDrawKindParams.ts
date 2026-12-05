import type { LongImplementDrawKind } from "./LongImplementDrawKind";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { ILongImplementDrawKindModels } from "./ILongImplementDrawKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface ILongImplementDrawKindParams<K extends LongImplementDrawKind> extends Partial<
  Record<LongImplementDrawDimension, number>
> {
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
