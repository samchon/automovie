import type { ICenterPath } from "./ICenterPath";
import type { FractionVector } from "./FractionVector";

export interface IAffineCenterPath extends ICenterPath {
  readonly type: "affine";
  readonly velocity: FractionVector;
}
