import { scaleMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { ProjectileRoundContactExactVector } from "./ProjectileRoundContactExactVector";

export function negateProjectileRoundContact(
  a: ProjectileRoundContactExactVector,
): ProjectileRoundContactExactVector {
  return [
    scaleMotionKeyFraction(a[0], -1n),
    scaleMotionKeyFraction(a[1], -1n),
    scaleMotionKeyFraction(a[2], -1n),
  ];
}
