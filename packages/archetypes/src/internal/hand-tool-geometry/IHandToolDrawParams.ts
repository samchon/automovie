import type { HandToolDrawKind } from "./HandToolDrawKind";
import type { IHandToolDrawKindParams } from "./IHandToolDrawKindParams";

/**
 * Saved selector, optional scene ID, applicable finite measurements and
 * table-knife model.
 */
export type IHandToolDrawParams = {
  [K in HandToolDrawKind]: IHandToolDrawKindParams<K>;
}[HandToolDrawKind];
