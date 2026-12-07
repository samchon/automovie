import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/** A fixed shape and its optionally bound native geometry. */
export interface IPreparedPhysicalGeometryShape {
  readonly collider: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">;
  readonly native?: ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
}
