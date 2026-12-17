import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IProjectileContinuePlacedWind } from "./IProjectileContinuePlacedWind";
import type { IProjectileContinueWindClock } from "./IProjectileContinueWindClock";
import { PROJECTILE_CONTINUE_WIND_CLOCK } from "./PROJECTILE_CONTINUE_WIND_CLOCK";
import type { ProjectileContinueWind } from "./ProjectileContinueWind";

/** Bind a successor leg to the same field, flattening repeated restarts. */
export function placeProjectileContinueWind(
  wind: IProjectileContinuePlacedWind,
  offset: number,
): ProjectileContinueWind {
  const clock: IProjectileContinueWindClock | undefined = wind[PROJECTILE_CONTINUE_WIND_CLOCK];
  const field: ProjectileContinueWind = clock?.field ?? wind;
  const start: number = (clock?.start ?? 0) + offset;
  const read: ProjectileContinueWind = (
    point: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 =>
    field(point, start + t);
  return Object.assign(read, {
    [PROJECTILE_CONTINUE_WIND_CLOCK]: { field, start },
  });
}
