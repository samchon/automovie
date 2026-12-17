import type { IGltfNodeTarget } from "./IGltfNodeTarget";
import type { IGltfPointerTarget } from "./IGltfPointerTarget";

/** Exactly one glTF node address or KHR_animation_pointer address. */
export type IGltfChannelTarget = IGltfNodeTarget | IGltfPointerTarget;
