import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITrouserTube } from "./ITrouserTube";

/** Bound the collider box after clipping away the parts outside the cloth's span. */
export function withinTube(
  corners: readonly IAutoMovieVector3[],
  tube: ITrouserTube,
): boolean {
  let radius: number = 0;
  for (const [index, start] of corners.entries()) {
    if (start.z >= tube.min && start.z <= tube.max)
      radius = Math.max(radius, Math.hypot(start.x, start.y));
    for (const bit of [1, 2, 4]) {
      if ((index & bit) !== 0) continue;
      const end: IAutoMovieVector3 = corners[index | bit]!;
      for (const plane of [tube.min, tube.max]) {
        if ((start.z < plane) === (end.z < plane)) continue;
        const fraction: number = (plane - start.z) / (end.z - start.z);
        radius = Math.max(radius, Math.hypot(
          start.x + (end.x - start.x) * fraction,
          start.y + (end.y - start.y) * fraction,
        ));
      }
    }
  }
  return radius + AutoMovieCoreFilmTolerance.SITE <= tube.radius;
}
