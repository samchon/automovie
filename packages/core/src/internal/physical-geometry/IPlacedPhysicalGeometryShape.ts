import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import type { AutoMovieCorePhysics } from "../../physics/AutoMovieCorePhysics";

/** Raw world bounds and local geometry retained by one placed scene part. */
export interface IPlacedPhysicalGeometryShape {
  readonly collider: IAutoMoviePreparePhysicalGeometry.ICollider;
  readonly bounds: IAutoMoviePhysicalShapeBounds.IResult;
  native?: ReturnType<typeof AutoMovieCorePhysics.prepareShapeContact>;
}
