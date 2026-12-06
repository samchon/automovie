import type { Scalar } from "./Scalar";
import type { FractionVector } from "./FractionVector";

export interface IRoundShape {
  readonly offset: FractionVector;
  readonly tip?: FractionVector;
  readonly radius: Scalar;
}
