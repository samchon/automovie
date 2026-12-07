import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import type { GroomingPropDrawKind } from "./GroomingPropDrawKind";
import type { IGroomingPropDrawKindModels } from "./IGroomingPropDrawKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface IGroomingPropDrawKindParams<K extends GroomingPropDrawKind> extends Partial<
  Record<GroomingPropDrawDimension, number>
> {
  /** Selects the prop builder and its admitted measurement records. */
  kind: K;

  /**
   * Selects a tube diameter or whole razor model when that kind owns a
   * catalogue.
   */
  model?: IGroomingPropDrawKindModels[K];

  /** Scene object ID, defaulting to `careItem`. */
  id?: string;
}
