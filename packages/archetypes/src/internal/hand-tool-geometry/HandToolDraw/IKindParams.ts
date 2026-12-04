import type { Kind } from "./Kind";
import type { Dimension } from "./Dimension";
import type { IKindModels } from "./IKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface IKindParams<K extends Kind> extends Partial<
  Record<Dimension, number>
> {
  /** Selects the tool's measurement table, model admission and body. */
  kind: K;

  /** Catalogue choice for a table knife. Omit it to draw the model. */
  model?: IKindModels[K];

  /** Scene object ID, defaulting to `tool`. */
  id?: string;
}
