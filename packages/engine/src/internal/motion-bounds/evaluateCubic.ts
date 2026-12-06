import { addScaled } from "./addScaled";
import type { Cubic } from "./Cubic";
import type { Scalar } from "./Scalar";
import type { FractionVector } from "./FractionVector";

export function evaluateCubic([a, b, c, d]: Cubic, u: Scalar): FractionVector {
  return addScaled(a, addScaled(b, addScaled(c, d, u), u), u);
}
