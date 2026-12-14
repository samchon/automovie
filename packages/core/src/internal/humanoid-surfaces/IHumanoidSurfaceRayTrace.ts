import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanoidSurfaceShapeReading } from "./IHumanoidSurfaceShapeReading";

export interface IHumanoidSurfaceRayTrace {
  /** The surface point, world metres. */
  point: IAutoMovieVector3;

  /** The ray's unit direction, world. */
  direction: IAutoMovieVector3;

  /** The collider left there. */
  left: IHumanoidSurfaceShapeReading;
}
