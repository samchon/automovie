import type { Cubic } from "./Cubic";
import type { FractionVector } from "./FractionVector";
import type { Scalar } from "./Scalar";
import { addScaled } from "./addScaled";

export function evaluateCubic([a, b, c, d]: Cubic, u: Scalar): FractionVector {
  return addScaled(a, addScaled(b, addScaled(c, d, u), u), u);
}
