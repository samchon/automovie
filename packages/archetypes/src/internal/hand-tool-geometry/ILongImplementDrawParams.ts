import type { LongImplementDrawKind } from "./LongImplementDrawKind";
import type { ILongImplementDrawKindParams } from "./ILongImplementDrawKindParams";

/**
 * The parameters: the kind, and any free dimension fixed to a value inside
 * its band.
 */
export type ILongImplementDrawParams = {
  [K in LongImplementDrawKind]: ILongImplementDrawKindParams<K>;
}[LongImplementDrawKind];
