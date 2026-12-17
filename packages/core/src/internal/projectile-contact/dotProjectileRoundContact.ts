import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ProjectileRoundContactExactVector } from "./ProjectileRoundContactExactVector";

export function dotProjectileRoundContact(
  a: ProjectileRoundContactExactVector,
  b: ProjectileRoundContactExactVector,
): IMotionKeyFraction {
  return addMotionKeyFractions(
    addMotionKeyFractions(
      multiplyMotionKeyFractions(a[0], b[0]),
      multiplyMotionKeyFractions(a[1], b[1]),
    ),
    multiplyMotionKeyFractions(a[2], b[2]),
  );
}
