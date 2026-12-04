import type { Kind } from "./Kind";
import type { Dimension } from "./Dimension";
import type { IKindModels } from "./IKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface IKindParams<K extends Kind> extends Partial<
  Record<Dimension, number>
> {
  /** Selects the producer and its bands or catalogue. */
  kind: K;

  /**
   * Catalogue choice for camera, tablet or radio. Saved phone and remote
   * recipes ignore this field. Their named inputs require its omission.
   */
  model?: IKindModels[K];

  /** Scene object ID, defaulting to `device`. */
  id?: string;
}
