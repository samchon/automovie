import { addMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";
import type { ProjectileRoundContactExactVector } from "./ProjectileRoundContactExactVector";

export function addProjectileRoundContact(
  a: ProjectileRoundContactExactVector,
  b: ProjectileRoundContactExactVector,
): ProjectileRoundContactExactVector {
  return [
    addMotionKeyFractions(a[0], b[0]),
    addMotionKeyFractions(a[1], b[1]),
    addMotionKeyFractions(a[2], b[2]),
  ];
}
