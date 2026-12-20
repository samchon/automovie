import type { HandToolDrawKind } from "./HandToolDrawKind";
import type { IHandToolDrawKindParams } from "./IHandToolDrawKindParams";

/**
 * Saved selector, optional scene ID, applicable finite measurements and
 * table-knife model.
 */
export type IHandToolDrawParams = {
  [K in HandToolDrawKind]: IHandToolDrawKindParams<K> & Record<Measurements[K], number>;
}[HandToolDrawKind];

interface Measurements {
  hammer: "length" | "mass" | "headMass" | "gripDiameter";
  saw: "length" | "blade" | "bladeWidth" | "mass" | "gripDiameter";
  screwdriver: "gripDiameter";
  spoon: "length" | "mass" | "bowl" | "gripDiameter";
  fork: "blade" | "bladeWidth" | "gripDiameter";
  ladle: "gripDiameter";
  knife: "gripDiameter";
  primingWire: "mass";
}
