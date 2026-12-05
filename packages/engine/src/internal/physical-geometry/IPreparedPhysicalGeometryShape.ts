import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

type Collider = IAutoMoviePreparePhysicalGeometry.ICollider;
type Shape = Omit<Collider, "pose">;

/** A fixed shape and its optionally bound native geometry. */
export interface IPreparedPhysicalGeometryShape {
  readonly collider: Shape;
  readonly native?: ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
}
