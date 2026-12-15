import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";

/** A fixed shape and its optionally bound native geometry. */
export interface IPreparedPhysicalGeometryShape {
  readonly collider: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">;
  readonly native?: ReturnType<typeof AutoMovieCorePhysics.prepareShapeContact>;
}
