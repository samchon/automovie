import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IFootBearing } from "./IFootBearing";
import type { IGaitMotion } from "./IGaitMotion";
import type { IStanceFoot } from "./IStanceFoot";
import { turnAbout } from "./turnAbout";

/** The level frame of a bearing sole, which turns on one point with the body where it is free to. */
export function pivotSole(
  foot: IStanceFoot, bearing: IFootBearing, root: (second: number) => IGaitMotion, second: number,
  level: IAutoMovieRigidTransform = bearing.place,
): IAutoMovieRigidTransform {
  if (!bearing.free) return level;
  const about: IAutoMovieVector3 = foot[bearing.about ?? "ball"];
  return turnAbout(level, about, root(second).heading - root(bearing.start).heading, about);
}
