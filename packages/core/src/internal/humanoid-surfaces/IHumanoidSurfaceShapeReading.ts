import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { IHumanoidSurfaceRayExit } from "./IHumanoidSurfaceRayExit";
import type { IHumanoidSurfaceRayNormal } from "./IHumanoidSurfaceRayNormal";

export interface IHumanoidSurfaceShapeReading {
  /**
   * Original admitted collider, borrowed only with its unchanged segment.
   */
  shape: IAutoMoviePhysicalShape;

  /**
   * Actual origin/direction intersection through the collider.
   */
  exit: IHumanoidSurfaceRayExit;

  /**
   * The collider's surface normal reader.
   */
  normal: IHumanoidSurfaceRayNormal;
}
