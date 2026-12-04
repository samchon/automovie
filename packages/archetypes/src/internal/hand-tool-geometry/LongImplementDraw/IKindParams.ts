import type { Kind } from "./Kind";
import type { Dimension } from "./Dimension";
import type { IKindModels } from "./IKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface IKindParams<K extends Kind> extends Partial<
  Record<Dimension, number>
> {
  /*
   * Which tool.
   */
  kind: K;

  /*
   * A fishing rod's model; drawn from the seed when absent.
   */
  model?: IKindModels[K];

  /*
   * The model's id, unique in a scene; `longTool` when absent.
   */
  id?: string;
}
