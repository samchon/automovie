import { createMeshDepthSampler as internalCreateMeshDepthSampler } from "../internal/mesh-ray-query/createMeshDepthSampler";
import { createMeshRayCaster as internalCreateMeshRayCaster } from "../internal/mesh-ray-query/createMeshRayCaster";
import { createMeshRayRefitter as internalCreateMeshRayRefitter } from "../internal/mesh-ray-query/createMeshRayRefitter";
import { prepareBoxRay as internalPrepareBoxRay } from "../internal/mesh-ray-query/prepareBoxRay";
import { refitRayHierarchyBoxes as internalRefitRayHierarchyBoxes } from "../internal/mesh-ray-query/refitRayHierarchyBoxes";

/** Shared mesh ray query operations. */
export namespace AutoMovieGeometryMeshRayQueryOperations {
  export const refitRayHierarchyBoxes = internalRefitRayHierarchyBoxes;
  export const createMeshRayCaster = internalCreateMeshRayCaster;
  export const prepareBoxRay = internalPrepareBoxRay;
  export const createMeshRayRefitter = internalCreateMeshRayRefitter;
  /**
   * Index a mesh for repeated axis-aligned depth queries.
   *
   * Finite query coordinates are mesh-local metres. Depth X reads Y/Z, depth Y
   * reads Z/X and depth Z reads X/Y. Covering triangles give the minimum and
   * maximum axial depth, which may be equal on one sheet. A miss returns null.
   * Winding is immaterial, shared edges are included and projections with zero
   * area are skipped. This is a surface envelope.
   *
   * The index copies its triangle coordinates. Later mesh changes leave answers
   * unchanged. Creation rejects malformed triangles or unrepresentable
   * projected area or bounds. A read rejects unrepresentable interpolation.
   *
   * @param mesh Resident surface, copied into the index.
   * @param axis Depth axis.
   * @returns The synchronous depth query.
   */
  export const createMeshDepthSampler = internalCreateMeshDepthSampler;
}
