import type { FractionVector } from "./FractionVector";
import type { ICenterPath } from "./ICenterPath";

export interface IAffineCenterPath extends ICenterPath {
  readonly type: "affine";
  readonly velocity: FractionVector;
}
