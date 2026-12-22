import type { ISolidMeshIncidenceHalfedge as internalISolidMeshIncidenceHalfedge } from "../internal/solid-mesh/ISolidMeshIncidenceHalfedge";
import type { ISolidMeshIncidenceState as internalISolidMeshIncidenceState } from "../internal/solid-mesh/ISolidMeshIncidenceState";
import { SOLID_MESH_AUTHORITIES as internalSOLID_MESH_AUTHORITIES } from "../internal/solid-mesh/SOLID_MESH_AUTHORITIES";
import { solidMeshConstraintsImages as internalSolidMeshConstraintsImages } from "../internal/solid-mesh/solidMeshConstraintsImages";
import { solidMeshConstraintsMidpoint as internalSolidMeshConstraintsMidpoint } from "../internal/solid-mesh/solidMeshConstraintsMidpoint";
import { solidMeshConstraintsSplit as internalSolidMeshConstraintsSplit } from "../internal/solid-mesh/solidMeshConstraintsSplit";
import { solidMeshConstraintsTurnKey as internalSolidMeshConstraintsTurnKey } from "../internal/solid-mesh/solidMeshConstraintsTurnKey";
import { solidMeshIncidenceOrder as internalSolidMeshIncidenceOrder } from "../internal/solid-mesh/solidMeshIncidenceOrder";
import { solidMeshIncidencePrepare as internalSolidMeshIncidencePrepare } from "../internal/solid-mesh/solidMeshIncidencePrepare";
import { solidMeshIncidenceTrace as internalSolidMeshIncidenceTrace } from "../internal/solid-mesh/solidMeshIncidenceTrace";
import { solidMeshLoopAligned as internalSolidMeshLoopAligned } from "../internal/solid-mesh/solidMeshLoopAligned";
import { solidMeshTessellateBridge as internalSolidMeshTessellateBridge } from "../internal/solid-mesh/solidMeshTessellateBridge";
import { solidMeshTessellatePoint as internalSolidMeshTessellatePoint } from "../internal/solid-mesh/solidMeshTessellatePoint";
import { solidMeshTessellateSeam as internalSolidMeshTessellateSeam } from "../internal/solid-mesh/solidMeshTessellateSeam";
import { solidMeshWriteEmit as internalSolidMeshWriteEmit } from "../internal/solid-mesh/solidMeshWriteEmit";
import { solidMeshWriteNormal as internalSolidMeshWriteNormal } from "../internal/solid-mesh/solidMeshWriteNormal";
import { solidMeshWriteOwner as internalSolidMeshWriteOwner } from "../internal/solid-mesh/solidMeshWriteOwner";
import { solidMeshWriteVertex as internalSolidMeshWriteVertex } from "../internal/solid-mesh/solidMeshWriteVertex";

/** Shared solid mesh operations. */
export namespace AutoMovieGeometrySolidMeshOperations {
  export type ISolidMeshIncidenceHalfedge = internalISolidMeshIncidenceHalfedge;
  export type ISolidMeshIncidenceState = internalISolidMeshIncidenceState;
  export const SOLID_MESH_AUTHORITIES = internalSOLID_MESH_AUTHORITIES;
  export const solidMeshConstraintsImages = internalSolidMeshConstraintsImages;
  export const solidMeshConstraintsMidpoint = internalSolidMeshConstraintsMidpoint;
  export const solidMeshConstraintsSplit = internalSolidMeshConstraintsSplit;
  export const solidMeshConstraintsTurnKey = internalSolidMeshConstraintsTurnKey;
  export const solidMeshIncidenceOrder = internalSolidMeshIncidenceOrder;
  export const solidMeshIncidencePrepare = internalSolidMeshIncidencePrepare;
  export const solidMeshIncidenceTrace = internalSolidMeshIncidenceTrace;
  export const solidMeshLoopAligned = internalSolidMeshLoopAligned;
  export const solidMeshTessellateBridge = internalSolidMeshTessellateBridge;
  export const solidMeshTessellatePoint = internalSolidMeshTessellatePoint;
  export const solidMeshTessellateSeam = internalSolidMeshTessellateSeam;
  export const solidMeshWriteEmit = internalSolidMeshWriteEmit;
  export const solidMeshWriteNormal = internalSolidMeshWriteNormal;
  export const solidMeshWriteOwner = internalSolidMeshWriteOwner;
  export const solidMeshWriteVertex = internalSolidMeshWriteVertex;
}
