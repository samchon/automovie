import type { IAutoMovieProjectile } from "@automovie/interface";

import { prepareProjectileDragFlight } from "../projectile-flight/prepareProjectileDragFlight";
import type { IProjectileDragDepartureDragFlight } from "./IProjectileDragDepartureDragFlight";

/**
 * The launch's own flight, else the one solved for it.
 */
export function prepareDragFlight(
  projectile: IAutoMovieProjectile,
): IProjectileDragDepartureDragFlight {
  try {
    return {
      flight:
        projectile.flight ??
        prepareProjectileDragFlight(
          projectile,
        ),
    };
  } catch (refusal: unknown) {
    return { flight: undefined, refusal };
  }
}
