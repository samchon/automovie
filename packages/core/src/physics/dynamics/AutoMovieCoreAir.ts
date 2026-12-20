import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
} from "@automovie/interface";

import { prepareAirProjectile } from "../../internal/physical-air/prepareAirProjectile";

/** Projectile samples used by the motion verification cases. */
export namespace AutoMovieCoreAir {
  /**
   * Prepare a reader of a projectile's state in seconds after launch.
   *
   * @param p The launch and optional drag, prepared flight and attitude.
   * @returns A state reader on the flight clock.
   */
  export function prepareProjectile(
    p: IAutoMovieProjectile,
  ): (t: number) => IAutoMovieProjectileState {
    return prepareAirProjectile(p);
  }
}
