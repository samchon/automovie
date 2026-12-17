import {
  multiplyMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ProjectileRoundContactExactVector } from "./ProjectileRoundContactExactVector";

export function scaleProjectileRoundContact(
  a: ProjectileRoundContactExactVector,
  b: IMotionKeyFraction,
): ProjectileRoundContactExactVector {
  return [
    multiplyMotionKeyFractions(a[0], b),
    multiplyMotionKeyFractions(a[1], b),
    multiplyMotionKeyFractions(a[2], b),
  ];
}
