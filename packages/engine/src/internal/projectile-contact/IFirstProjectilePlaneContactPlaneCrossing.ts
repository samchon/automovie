import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieEnginePhysicalProjectile } from "../../physics/AutoMovieEnginePhysicalProjectile";

export interface IFirstProjectilePlaneContactPlaneCrossing {
  readonly type: AutoMovieEnginePhysicalProjectile.IPlaneContact["type"];
  readonly bracket: IAutoMovieMotionInterval;
}
