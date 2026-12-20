import { emptyMeshTarget as internalEmptyMeshTarget } from "../internal/mesh-building/emptyMeshTarget";
import { meshOf as internalMeshOf } from "../internal/mesh-building/meshOf";
import { pushFlatTriangle as internalPushFlatTriangle } from "../internal/mesh-building/pushFlatTriangle";

/** Shared mesh building operations. */
export namespace AutoMovieGeometryMeshBuildingOperations {
  export const emptyMeshTarget = internalEmptyMeshTarget;
  export const meshOf = internalMeshOf;
  export const pushFlatTriangle = internalPushFlatTriangle;
}
