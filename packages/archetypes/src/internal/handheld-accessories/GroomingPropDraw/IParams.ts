import type { Kind } from "./Kind";
import type { IKindParams } from "./IKindParams";

/**
 * Saved kind and optional scene ID, finite band settings and applicable
 * model.
 */
export type IParams = {
  [K in Kind]: IKindParams<K>;
}[Kind];
