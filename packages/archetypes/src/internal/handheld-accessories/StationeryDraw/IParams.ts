import type { Kind } from "./Kind";
import type { IKindParams } from "./IKindParams";

/**
 * Saved kind, optional scene ID and compatible fixed dimensions or clipboard
 * model.
 */
export type IParams = {
  [K in Kind]: IKindParams<K>;
}[Kind];
