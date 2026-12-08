import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/** Raw world bounds and local geometry retained by one placed scene part. */
export interface IPlacedPhysicalGeometryShape {
  readonly collider: IAutoMoviePreparePhysicalGeometry.ICollider;
  readonly bounds: IAutoMoviePhysicalShapeBounds.IResult;
  native?: ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
}
