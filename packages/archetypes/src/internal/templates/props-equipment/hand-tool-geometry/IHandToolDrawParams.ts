import type { HandToolDrawKind } from "./HandToolDrawKind";
import type { IHandToolDrawKindParams } from "./IHandToolDrawKindParams";
import type { IHandToolOptions } from "./IHandToolOptions";

/**
 * Saved selector, optional scene ID, applicable finite measurements, the kind's
 * own forms and table-knife model.
 */
export type IHandToolDrawParams = {
  [K in HandToolDrawKind]: IHandToolDrawKindParams<K> &
    Record<Measurements[K], number> &
    IHandToolOptions[K];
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
