import { createMeshRayRefitter as internalCreateMeshRayRefitter } from "../internal/mesh-ray-query/createMeshRayRefitter";
import { prepareBoxRay as internalPrepareBoxRay } from "../internal/mesh-ray-query/prepareBoxRay";
import { createMeshRayCaster as internalCreateMeshRayCaster } from "../internal/mesh-ray-query/createMeshRayCaster";
import { refitRayHierarchyBoxes as internalRefitRayHierarchyBoxes } from "../internal/mesh-ray-query/refitRayHierarchyBoxes";

/** Shared mesh ray query operations. */
export namespace AutoMovieGeometryMeshRayQueryOperations {
  export const refitRayHierarchyBoxes = internalRefitRayHierarchyBoxes;
  export const createMeshRayCaster = internalCreateMeshRayCaster;
  export const prepareBoxRay = internalPrepareBoxRay;
  export const createMeshRayRefitter = internalCreateMeshRayRefitter;
}
