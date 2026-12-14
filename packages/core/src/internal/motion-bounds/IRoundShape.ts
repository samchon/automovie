import type { FractionVector } from "./FractionVector";
import type { Scalar } from "./Scalar";

export interface IRoundShape {
  readonly offset: FractionVector;
  readonly tip?: FractionVector;
  readonly radius: Scalar;
}
