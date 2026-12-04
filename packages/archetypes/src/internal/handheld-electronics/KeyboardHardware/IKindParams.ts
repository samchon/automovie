import type { Kind } from "./Kind";
import type { Dimension } from "./Dimension";
import type { IKindModels } from "./IKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface IKindParams<K extends Kind> extends Partial<
  Record<Dimension, number>
> {
  /*
   * Which keyboard.
   */
  kind: K;

  /*
   * The kind's model; drawn from the seed when absent.
   */
  model?: IKindModels[K];

  /*
   * The model's id, unique in a scene; `keyboard` when absent.
   */
  id?: string;
}
