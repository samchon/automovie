import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
} from "@automovie/interface";

import { prepareAirProjectile } from "../physical-air/prepareAirProjectile";

/**
 * A projectile's state; an invalid projectile's refusal comes where its state
 * is first read.
 */
export function prepareProjectileContinueState(
  projectile: IAutoMovieProjectile,
): (t: number) => IAutoMovieProjectileState {
  try {
    return prepareAirProjectile(projectile);
  } catch (refusal) {
    return () => {
      throw refusal;
    };
  }
}
