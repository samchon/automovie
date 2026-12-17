import { subtractMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";
import type { ProjectileRoundContactExactVector } from "./ProjectileRoundContactExactVector";

export function subtractProjectileRoundContact(
  a: ProjectileRoundContactExactVector,
  b: ProjectileRoundContactExactVector,
): ProjectileRoundContactExactVector {
  return [
    subtractMotionKeyFractions(a[0], b[0]),
    subtractMotionKeyFractions(a[1], b[1]),
    subtractMotionKeyFractions(a[2], b[2]),
  ];
}
