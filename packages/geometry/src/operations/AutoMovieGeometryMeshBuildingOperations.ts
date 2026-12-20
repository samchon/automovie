import { revolveProfile as internalRevolveProfile } from "../internal/form-geometry/revolveProfile";
import { buildConvexHull as internalBuildConvexHull } from "../internal/mesh-building/buildConvexHull";
import { buildPolyhedron as internalBuildPolyhedron } from "../internal/mesh-building/buildPolyhedron";
import { emptyMeshTarget as internalEmptyMeshTarget } from "../internal/mesh-building/emptyMeshTarget";
import { meshOf as internalMeshOf } from "../internal/mesh-building/meshOf";
import { pushFlatTriangle as internalPushFlatTriangle } from "../internal/mesh-building/pushFlatTriangle";
import { revolveMeridians as internalRevolveMeridians } from "../internal/mesh-building/revolveMeridians";

/** Shared mesh building operations. */
export namespace AutoMovieGeometryMeshBuildingOperations {
  export const buildConvexHull = internalBuildConvexHull;
  export const buildPolyhedron = internalBuildPolyhedron;
  export const emptyMeshTarget = internalEmptyMeshTarget;
  export const meshOf = internalMeshOf;
  export const pushFlatTriangle = internalPushFlatTriangle;
  /** Keep every sector's complete meridian for registered corner correspondence. */
  export const revolveMeridians = internalRevolveMeridians;
  /** Revolve a meridian around Y in profile order with one vertex per pole. */
  export const revolveProfile = internalRevolveProfile;
}
