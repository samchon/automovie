import type { Kind } from "./Kind";
import type { IKindParams } from "./IKindParams";

/**
 * Saved selector, optional scene ID, applicable finite measurements and
 * table-knife model.
 */
export type IParams = {
  [K in Kind]: IKindParams<K>;
}[Kind];
