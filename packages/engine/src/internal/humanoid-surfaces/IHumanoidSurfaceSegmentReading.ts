import type {
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShapeBounds,
} from "@automovie/interface";

import type { IHumanoidSurfaceShapeReading } from "./IHumanoidSurfaceShapeReading";

export interface IHumanoidSurfaceSegmentReading {
  /** The segment, borrowed from the unchanged profile. */
  segment: IAutoMoviePhysicalSegment;

  /** Its neutral world-axis bounds. */
  bounds: IAutoMoviePhysicalShapeBounds.IResult;

  /** Its colliders' readers, in shape order. */
  shapes: IHumanoidSurfaceShapeReading[];
}
