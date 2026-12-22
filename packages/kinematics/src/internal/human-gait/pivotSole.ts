import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IFootBearing } from "./IFootBearing";
import type { IGaitMotion } from "./IGaitMotion";
import type { IStanceFoot } from "./IStanceFoot";
import { turnAbout } from "./turnAbout";

/** The level frame of a bearing sole, which turns on its ball with the body where it is free to. */
export function pivotSole(
  foot: IStanceFoot, bearing: IFootBearing, root: (second: number) => IGaitMotion, second: number,
  level: IAutoMovieRigidTransform = bearing.place,
): IAutoMovieRigidTransform {
  return bearing.free
    ? turnAbout(level, foot.ball, root(second).heading - root(bearing.start).heading, foot.ball) : level;
}
