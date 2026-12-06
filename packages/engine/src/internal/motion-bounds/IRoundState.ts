import type { Scalar } from "./Scalar";
import type { FractionVector } from "./FractionVector";

export interface IRoundState {
  readonly a: FractionVector;
  readonly b: FractionVector;
  readonly delta: FractionVector;
  readonly square: Scalar;
  readonly sign: number;
}
