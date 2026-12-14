import type { IAutoMovieProjectile } from "@automovie/interface";

import { placeProjectileContinueWind } from "./placeProjectileContinueWind";
import { prepareProjectileDragFlight } from "./prepareProjectileDragFlight";

/**
 * The projectile launched on again from a new state: its launch fields replaced
 * and, when it has drag, its flight built afresh from them, so no reader finds
 * the flight of the earlier launch.
 */
export function relaunchedProjectileContinue(
  projectile: IAutoMovieProjectile,
  start: number,
  changes: Partial<IAutoMovieProjectile>,
): IAutoMovieProjectile {
  const { flight: _earlier, ...rest }: IAutoMovieProjectile = projectile;
  const drag: IAutoMovieProjectile.IDrag | undefined = projectile.drag;
  const next: IAutoMovieProjectile = {
    ...rest,
    ...changes,
    ...(drag?.wind === undefined
      ? {}
      : { drag: { ...drag, wind: placeProjectileContinueWind(drag.wind, start) } }),
  };
  return next.drag === undefined
    ? next
    : {
        ...next,
        flight:
          prepareProjectileDragFlight(next),
      };
}
