import type { IMeshBind } from "../internal/mesh-follow/IMeshBind";
import type { boxMeshSheet } from "../internal/mesh-follow/boxMeshSheet";

/** Static surface binding and nearest-face operations on an indexed triangle sheet. */
export type { IMeshBind as IBind } from "../internal/mesh-follow/IMeshBind";
export type { IMeshPlace as IPlace } from "../internal/mesh-follow/IMeshPlace";
export type { IMeshSheet as ISheet } from "../internal/mesh-follow/IMeshSheet";
export type { IMeshSurface as ISurface } from "../internal/mesh-follow/IMeshSurface";
export type { MeshFollow as Follow } from "../internal/mesh-follow/MeshFollow";
export { boxMeshSheet as box } from "../internal/mesh-follow/boxMeshSheet";
export { findMeshPlace as find } from "../internal/mesh-follow/findMeshPlace";
export { frameMeshFace as frame } from "../internal/mesh-follow/frameMeshFace";
export { measureMeshFace as measure } from "../internal/mesh-follow/measureMeshFace";
export { prepareMeshFollow as prepare } from "../internal/mesh-follow/prepareMeshFollow";
export { prepareMeshSheet as prepareSheet } from "../internal/mesh-follow/prepareMeshSheet";
export { spreadMeshSheet as spread } from "../internal/mesh-follow/spreadMeshSheet";

export type IEntry = boxMeshSheet.IEntry;
export type Vector = IMeshBind.Vector;
