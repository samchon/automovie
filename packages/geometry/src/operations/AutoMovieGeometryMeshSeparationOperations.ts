import { markMeshClearance as internalMarkMeshClearance } from "../internal/mesh-clearance/markMeshClearance";
import { measureMeshClearance as internalMeasureMeshClearance } from "../internal/mesh-clearance/measureMeshClearance";
import { minimizeMeshClearance as internalMinimizeMeshClearance } from "../internal/mesh-clearance/minimizeMeshClearance";
import { boundConvexSeparation as internalBoundConvexSeparation } from "../internal/mesh-separation/boundConvexSeparation";
import { boundProjectionSeparation as internalBoundProjectionSeparation } from "../internal/mesh-separation/boundProjectionSeparation";
import { boundTriangleAttachmentContact as internalBoundTriangleAttachmentContact } from "../internal/mesh-separation/boundTriangleAttachmentContact";
import { createMeshSeparationQuery as internalCreateMeshSeparationQuery } from "../internal/mesh-separation/createMeshSeparationQuery";
import { locateMeshGap as internalLocateMeshGap } from "../internal/mesh-separation/locateMeshGap";
import { measureProjectionIntervals as internalMeasureProjectionIntervals } from "../internal/mesh-separation/measureProjectionIntervals";
import { prepareMeshGapSurface as internalPrepareMeshGapSurface } from "../internal/mesh-separation/prepareMeshGapSurface";
import { prepareMeshSeparationQuery as internalPrepareMeshSeparationQuery } from "../internal/mesh-separation/prepareMeshSeparationQuery";
import { triangleDistance2 as internalTriangleDistance2 } from "../internal/mesh-separation/triangleDistance2";

/** Shared mesh separation operations. */
export namespace AutoMovieGeometryMeshSeparationOperations {
  export const triangleDistance2 = internalTriangleDistance2;
  export const markMeshClearance = internalMarkMeshClearance;
  export const measureMeshClearance = internalMeasureMeshClearance;
  export const minimizeMeshClearance = internalMinimizeMeshClearance;
  export const boundConvexSeparation = internalBoundConvexSeparation;
  export const boundProjectionSeparation = internalBoundProjectionSeparation;
  export const boundTriangleAttachmentContact = internalBoundTriangleAttachmentContact;
  export const createMeshSeparationQuery = internalCreateMeshSeparationQuery;
  export const locateMeshGap = internalLocateMeshGap;
  export const prepareMeshGapSurface = internalPrepareMeshGapSurface;
  export const measureProjectionIntervals = internalMeasureProjectionIntervals;
  export const prepareMeshSeparationQuery = internalPrepareMeshSeparationQuery;
}
