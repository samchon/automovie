import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
} from "@automovie/engine";

import type { ITabletopArm } from "./ITabletopArm";

/** Check all interperformer solids, with skin give only at the clasp. */
export function clearTabletopArm(a: ITabletopArm, b: ITabletopArm): boolean {
  for (const x of a.segments)
    for (const y of b.segments) {
      const gap: number =
        x.bone === a.hand && y.bone === b.hand
          ? -AutoMovieEngineFilmTolerance.SELF
          : 0;
      for (const one of x.shapes)
        for (const other of y.shapes)
          if (
            AutoMovieEnginePhysics.preparePhysicalShapePairDistance(one, other)(
              x.pose,
              y.pose,
            ) < gap
          )
            return false;
    }
  return true;
}
