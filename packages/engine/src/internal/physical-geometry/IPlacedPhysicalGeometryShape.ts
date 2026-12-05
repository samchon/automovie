import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

type Collider = IAutoMoviePreparePhysicalGeometry.ICollider;
type Bounds = IAutoMoviePhysicalShapeBounds.IResult;

/** Raw world bounds and local geometry retained by one placed scene part. */
export interface IPlacedPhysicalGeometryShape {
  readonly collider: Collider;
  readonly bounds: Bounds;
  native?: ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
}
