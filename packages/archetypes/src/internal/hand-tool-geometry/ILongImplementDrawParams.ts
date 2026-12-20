import type { ILongImplementDrawKindParams } from "./ILongImplementDrawKindParams";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";

/**
 * The parameters: the kind, and any free dimension fixed to a value inside
 * its band.
 */
export type ILongImplementDrawParams = {
  [K in LongImplementDrawKind]: ILongImplementDrawKindParams<K> & (K extends "forestAxe" ? { pollInset: number } : object);
}[LongImplementDrawKind];
