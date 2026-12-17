import {
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import type { ProjectileRoundContactExactVector } from "./ProjectileRoundContactExactVector";

export function crossProjectileRoundContact(
  a: ProjectileRoundContactExactVector,
  b: ProjectileRoundContactExactVector,
): ProjectileRoundContactExactVector {
  return [
    subtractMotionKeyFractions(
      multiplyMotionKeyFractions(a[1], b[2]),
      multiplyMotionKeyFractions(a[2], b[1]),
    ),
    subtractMotionKeyFractions(
      multiplyMotionKeyFractions(a[2], b[0]),
      multiplyMotionKeyFractions(a[0], b[2]),
    ),
    subtractMotionKeyFractions(
      multiplyMotionKeyFractions(a[0], b[1]),
      multiplyMotionKeyFractions(a[1], b[0]),
    ),
  ];
}
