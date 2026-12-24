import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import type { IHumanoidSurfaceSegment } from "./IHumanoidSurfaceSegment";
import type { IHumanoidSurfaceShapeReading } from "./IHumanoidSurfaceShapeReading";

export interface IHumanoidSurfaceSegmentReading {
  /** The segment, borrowed from the unchanged profile. */
  segment: IHumanoidSurfaceSegment;

  /** Its neutral world-axis bounds. */
  bounds: IAutoMoviePhysicalShapeBounds.IResult;

  /** Its colliders' readers, in shape order. */
  shapes: IHumanoidSurfaceShapeReading[];
}
