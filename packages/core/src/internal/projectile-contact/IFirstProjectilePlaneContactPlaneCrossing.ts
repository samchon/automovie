import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieCorePhysicalProjectile } from "../../physics/dynamics/AutoMovieCorePhysicalProjectile";

export interface IFirstProjectilePlaneContactPlaneCrossing {
  readonly type: AutoMovieCorePhysicalProjectile.IPlaneContact["type"];
  readonly bracket: IAutoMovieMotionInterval;
}
