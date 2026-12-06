import type {
  IAutoMovieProjectile,
  IAutoMovieVector3,
  IAutoMovieProjectileState,
} from "@automovie/interface";

import type { IBallisticProjectileKinematics } from "./IBallisticProjectileKinematics";
import { addScaled } from "../vectors/vector3";

/** Independent reads of a drag-free projectile's centre and velocity. */
export function prepareBallisticProjectileKinematics(
  projectile: Pick<IAutoMovieProjectile, "origin" | "velocity" | "gravity">,
): IBallisticProjectileKinematics {
  function position(seconds: number): IAutoMovieVector3 {
    return addScaled(
      addScaled(
        projectile.origin,
        projectile.velocity,
        seconds,
      ),
      projectile.gravity,
      0.5 * seconds * seconds,
    );
  }
  function velocity(seconds: number): IAutoMovieVector3 {
    return addScaled(
      projectile.velocity,
      projectile.gravity,
      seconds,
    );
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
