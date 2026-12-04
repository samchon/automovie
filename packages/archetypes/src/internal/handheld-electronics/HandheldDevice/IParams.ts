import type { Kind } from "./Kind";
import type { IKindParams } from "./IKindParams";

/** Saved kind and applicable author settings for the selected named producer. */
export type IParams = {
  [K in Kind]: IKindParams<K>;
}[Kind];
