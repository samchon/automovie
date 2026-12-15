import type {
  IAutoMovieHit,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalProjectile } from "../../physics/dynamics/AutoMovieCorePhysicalProjectile";
import { findFirstProjectileContact } from "./findFirstProjectileContact";

/**
 * Find first contact and retain drag output for playback of the same leg.
 *
 * A finite search with colliders retains built-in drag chunks through the
 * hit, or through the span end when clear. Reads within this prefix use
 * only its stored Hermite intervals. Later reads can integrate from the last
 * retained chunk without changing the reader. A supplied flight from another
 * implementation is used as given.
 *
 * @param projectile The launch state.
 * @param colliders Colliders to sweep against.
 * @param span The search span, seconds since launch.
 * @param options The swept shape and contact settings.
 * @returns The same hit as `firstContact` and the projectile for playback.
 */
export function findFirstProjectileContactFlight(
  projectile: IAutoMovieProjectile,
  colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
  span: IAutoMovieProjectileFirstContact.ISpan,
  options: IAutoMovieProjectileFirstContact.IOptions,
): AutoMovieCorePhysicalProjectile.IFlightContact {
  let prepared: IAutoMovieProjectile = projectile;
  const hit: IAutoMovieHit | null = findFirstProjectileContact(
    projectile,
    colliders,
    span,
    options,
    (flown: IAutoMovieProjectile): void => {
      prepared = flown;
    },
  );
  return { hit, projectile: prepared };
}
