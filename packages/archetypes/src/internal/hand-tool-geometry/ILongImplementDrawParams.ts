import type { ILongImplementDrawKindParams } from "./ILongImplementDrawKindParams";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";

/** Each selected implement requires its own measured inputs. */
export type ILongImplementDrawParams = {
  [K in LongImplementDrawKind]: ILongImplementDrawKindParams<K> & Record<Inputs[K], number>;
}[LongImplementDrawKind];

type Swept =
  | "length"
  | "width"
  | "shaftDiameter"
  | "upperGripHeight"
  | "lowerGripHeight"
  | "mass";

interface Inputs {
  forestAxe: "pollInset";
  broom: Swept;
  mop: Swept;
  shovel: "length" | "width" | "crossbar" | "shaftDiameter" | "mass";
  fishingRod: "shaftDiameter";
  sling: "loop" | "knot" | "mass";
  atlatl: "thickness" | "mass";
  spongeRammer: never;
  worm: never;
  trailHandspike: never;
}
