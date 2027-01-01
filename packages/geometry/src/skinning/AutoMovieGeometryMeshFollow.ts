import { boxMeshSheet } from "../internal/mesh-follow/operations/boxMeshSheet";
import { findMeshPlace } from "../internal/mesh-follow/operations/findMeshPlace";
import { frameMeshFace } from "../internal/mesh-follow/operations/frameMeshFace";
import { measureMeshFace } from "../internal/mesh-follow/operations/measureMeshFace";
import { prepareMeshFollow } from "../internal/mesh-follow/operations/prepareMeshFollow";
import { prepareMeshSheet } from "../internal/mesh-follow/operations/prepareMeshSheet";
import { spreadMeshSheet } from "../internal/mesh-follow/operations/spreadMeshSheet";
import { localMeshPlace } from "../internal/mesh-follow/localMeshPlace";
import { boxMeshFace } from "./boxMeshFace";

/** Static surface binding and nearest-face operations on an indexed triangle sheet. */
export type { IMeshBind as IBind } from "../internal/mesh-follow/IMeshBind";
export type { IMeshPlace as IPlace } from "../internal/mesh-follow/IMeshPlace";
export type { IMeshSheet as ISheet } from "../internal/mesh-follow/IMeshSheet";
export type { IMeshSheetEntry as IEntry } from "../internal/mesh-follow/IMeshSheetEntry";
export type { IMeshSurface as ISurface } from "../internal/mesh-follow/IMeshSurface";
export type { MeshFollow as Follow } from "../internal/mesh-follow/MeshFollow";
export type { MeshFollowVector as Vector } from "../internal/mesh-follow/MeshFollowVector";

/** Index the retained faces by their neutral axis-aligned bounds. */
export function box(...args: Parameters<typeof boxMeshSheet>): ReturnType<typeof boxMeshSheet> {
  return boxMeshSheet(...args);
}

export namespace box {
  export type IEntry = boxMeshSheet.IEntry;

  /** Read the three corners once to bound one indexed triangle. */
  export const face = boxMeshFace;
}

/** Find the nearest face below an exclusive squared distance, breaking ties by face order. */
export function find(...args: Parameters<typeof findMeshPlace>): ReturnType<typeof findMeshPlace> {
  return findMeshPlace(...args);
}

/**
 * Descend the incident faces from a retained face, without jumping between
 * disconnected sheets. Supply one mark per face and a fresh nonzero stamp.
 * Equal gaps prefer the earlier face. Offsets affect ordering only.
 */
export function local(...args: Parameters<typeof localMeshPlace>): ReturnType<typeof localMeshPlace> {
  return localMeshPlace(...args);
}

/** Return local axes along, off and across the face, or null for a collapsed face. */
export function frame(...args: Parameters<typeof frameMeshFace>): ReturnType<typeof frameMeshFace> {
  return frameMeshFace(...args);
}

/** Write barycentric shares and return the squared distance to the face. */
export function measure(...args: Parameters<typeof measureMeshFace>): number {
  return measureMeshFace(...args);
}

/** Bind points to a neutral sheet for repeated poses, optionally reusing its topology and bounds. */
export function prepare(...args: Parameters<typeof prepareMeshFollow>): ReturnType<typeof prepareMeshFollow> {
  return prepareMeshFollow(...args);
}

/** Index incident faces while retaining original ordinals after repeated-row faces are skipped. */
export function prepareSheet(...args: Parameters<typeof prepareMeshSheet>): ReturnType<typeof prepareMeshSheet> {
  return prepareMeshSheet(...args);
}

/** Visit connected faces inside a ball until the visitor stops the walk. */
export function spread(...args: Parameters<typeof spreadMeshSheet>): boolean {
  return spreadMeshSheet(...args);
}
