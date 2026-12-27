import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanMound } from "./IHumanMound";
import { moundHumanBreast } from "./moundHumanBreast";

/** Add both projections in drawing order to a radius of the rib cage. */
export function raiseHumanBust(
  radius: number,
  mound: IHumanMound,
  direction: number,
  off: number,
): number {
  radius +=
    mound.height * moundHumanBreast(mound, AutoMovieGeometryMath.shortestDegrees(direction - mound.direction), off);
  radius +=
    mound.height * moundHumanBreast(mound, AutoMovieGeometryMath.shortestDegrees(direction - (180 - mound.direction)), off);
  return radius;
}
