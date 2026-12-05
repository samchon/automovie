import type { GroomingPropDrawKind } from "./GroomingPropDrawKind";
import type { IGroomingPropDrawKindParams } from "./IGroomingPropDrawKindParams";

/**
 * Saved kind and optional scene ID, finite band settings and applicable
 * model.
 */
export type IGroomingPropDrawParams = {
  [K in GroomingPropDrawKind]: IGroomingPropDrawKindParams<K>;
}[GroomingPropDrawKind];
