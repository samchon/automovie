import type { Kind } from "./Kind";
import type { IKindParams } from "./IKindParams";

/**
 * The parameters: the kind, and any free dimension fixed to a value inside
 * its band.
 */
export type IParams = {
  [K in Kind]: IKindParams<K>;
}[Kind];
