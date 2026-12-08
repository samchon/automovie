import type { FractionVector } from "./FractionVector";
import type { Scalar } from "./Scalar";

export interface IRoundState {
  readonly a: FractionVector;
  readonly b: FractionVector;
  readonly delta: FractionVector;
  readonly square: Scalar;
  readonly sign: number;
}
