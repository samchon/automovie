import type { ISmokingPropDrawKindParams } from "./ISmokingPropDrawKindParams";
import type { SmokingPropDrawKind } from "./SmokingPropDrawKind";

/**
 * The parameters: the kind, and any free dimension fixed to a value inside
 * its band.
 */
export type ISmokingPropDrawParams = {
  [K in SmokingPropDrawKind]: ISmokingPropDrawKindParams<K>;
}[SmokingPropDrawKind];
