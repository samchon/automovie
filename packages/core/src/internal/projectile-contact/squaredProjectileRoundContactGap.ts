import {
  addMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ProjectileRoundContactQuadraticPath } from "./ProjectileRoundContactQuadraticPath";
import { dotProjectileRoundContact } from "./dotProjectileRoundContact";

/** Write the squared separation minus radius squared in ascending powers. */
export function squaredProjectileRoundContactGap(
  path: ProjectileRoundContactQuadraticPath,
  radius: IMotionKeyFraction,
): readonly IMotionKeyFraction[] {
  const [p, v, a]: ProjectileRoundContactQuadraticPath = path;
  return [
    subtractMotionKeyFractions(dotProjectileRoundContact(p, p), radius),
    scaleMotionKeyFraction(dotProjectileRoundContact(p, v), 2n),
    addMotionKeyFractions(
      dotProjectileRoundContact(v, v),
      scaleMotionKeyFraction(dotProjectileRoundContact(p, a), 2n),
    ),
    scaleMotionKeyFraction(dotProjectileRoundContact(v, a), 2n),
    dotProjectileRoundContact(a, a),
  ];
}
