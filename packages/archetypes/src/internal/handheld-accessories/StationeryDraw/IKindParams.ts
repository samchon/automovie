import type { Kind } from "./Kind";
import type { Dimension } from "./Dimension";
import type { IKindModels } from "./IKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface IKindParams<K extends Kind> extends Partial<
  Record<Dimension, number>
> {
  /** Selects the named construction and its measurement table. */
  kind: K;

  /**
   * Catalogue model for clipboard recipes. Other kinds have an empty model
   * table.
   */
  model?: IKindModels[K];

  /** Scene object ID, defaulting to `stationery`. */
  id?: string;
}
