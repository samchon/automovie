import type { ProjectileRoundContactExactVector } from "./ProjectileRoundContactExactVector";
import type { ProjectileRoundContactQuadratic } from "./ProjectileRoundContactQuadratic";
import type { ProjectileRoundContactQuadraticPath } from "./ProjectileRoundContactQuadraticPath";
import { dotProjectileRoundContact } from "./dotProjectileRoundContact";

/** Read the unnormalized projection coefficients of a path. */
export function projectProjectileRoundContact(
  path: ProjectileRoundContactQuadraticPath,
  axis: ProjectileRoundContactExactVector,
): ProjectileRoundContactQuadratic {
  return [
    dotProjectileRoundContact(path[0], axis),
    dotProjectileRoundContact(path[1], axis),
    dotProjectileRoundContact(path[2], axis),
  ];
}
