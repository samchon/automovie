import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { addScaled } from "../vectors/vector3";
import type { IBallisticProjectileKinematics } from "./IBallisticProjectileKinematics";

/** Independent reads of a drag-free projectile's centre and velocity. */
export function prepareBallisticProjectileKinematics(
  projectile: Pick<IAutoMovieProjectile, "origin" | "velocity" | "gravity">,
): IBallisticProjectileKinematics {
  function position(seconds: number): IAutoMovieVector3 {
    return addScaled(
      addScaled(projectile.origin, projectile.velocity, seconds),
      projectile.gravity,
      0.5 * seconds * seconds,
    );
  }
  function velocity(seconds: number): IAutoMovieVector3 {
    return addScaled(projectile.velocity, projectile.gravity, seconds);
  }
  return {
    position,
    velocity,
    state: (seconds: number): IAutoMovieProjectileState => ({
      position: position(seconds),
      velocity: velocity(seconds),
    }),
  };
}
