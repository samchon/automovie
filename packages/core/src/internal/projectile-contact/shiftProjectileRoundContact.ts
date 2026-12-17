import type { ProjectileRoundContactExactVector } from "./ProjectileRoundContactExactVector";
import type { ProjectileRoundContactQuadraticPath } from "./ProjectileRoundContactQuadraticPath";
import { subtractProjectileRoundContact } from "./subtractProjectileRoundContact";

/** Express a quadratic path relative to a feature's origin. */
export function shiftProjectileRoundContact(
  path: ProjectileRoundContactQuadraticPath,
  origin: ProjectileRoundContactExactVector,
): ProjectileRoundContactQuadraticPath {
  return [subtractProjectileRoundContact(path[0], origin), path[1], path[2]];
}
