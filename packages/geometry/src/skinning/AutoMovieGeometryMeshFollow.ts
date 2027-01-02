/** Static surface binding and nearest-face operations on an indexed triangle sheet. */
export type { IMeshBind as IBind } from "../internal/mesh-follow/IMeshBind";
export type { IMeshPlace as IPlace } from "../internal/mesh-follow/IMeshPlace";
export type { IMeshSheet as ISheet } from "../internal/mesh-follow/IMeshSheet";
export type { IMeshSheetEntry as IEntry } from "../internal/mesh-follow/IMeshSheetEntry";
export type { IMeshSurface as ISurface } from "../internal/mesh-follow/IMeshSurface";
export type { MeshFollow as Follow } from "../internal/mesh-follow/MeshFollow";
export type { MeshFollowVector as Vector } from "../internal/mesh-follow/MeshFollowVector";

export { box } from "./mesh-follow/box";
export { find } from "./mesh-follow/find";
export { local } from "./mesh-follow/local";
export { frame } from "./mesh-follow/frame";
export { measure } from "./mesh-follow/measure";
export { prepare } from "./mesh-follow/prepare";
export { prepareSheet } from "./mesh-follow/prepareSheet";
export { spread } from "./mesh-follow/spread";
