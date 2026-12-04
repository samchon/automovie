import type { Kind } from "./Kind";
import type { Dimension } from "./Dimension";
import type { IKindModels } from "./IKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface IKindParams<K extends Kind> extends Partial<
  Record<Dimension, number>
> {
  /** Selects the prop builder and its admitted measurement records. */
  kind: K;

  /**
   * Selects a tube diameter or whole razor model when that kind owns a
   * catalogue.
   */
  model?: IKindModels[K];

  /** Scene object ID, defaulting to `careItem`. */
  id?: string;
}
