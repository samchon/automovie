import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ProjectileRoundContactQuadratic } from "./ProjectileRoundContactQuadratic";

export function evaluateProjectileRoundContact(
  path: ProjectileRoundContactQuadratic,
  t: IMotionKeyFraction,
): IMotionKeyFraction {
  return addMotionKeyFractions(
    path[0],
    multiplyMotionKeyFractions(
      t,
      addMotionKeyFractions(path[1], multiplyMotionKeyFractions(t, path[2])),
    ),
  );
}
