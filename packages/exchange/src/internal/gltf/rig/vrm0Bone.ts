import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { HUMANOID_BONES } from "./HUMANOID_BONES";
import { VRM0_THUMB_NAMES } from "./VRM0_THUMB_NAMES";

/**
 * Read a VRM 0.x bone name as its VRM 1.0 slot. VRM 1.0 renamed the thumb
 * chain, so 0.x `ThumbProximal` is the 1.0 `ThumbMetacarpal` and 0.x
 * `ThumbIntermediate` the 1.0 `ThumbProximal`; every other name is shared.
 */
export function vrm0Bone(value: unknown): AutoMovieHumanoidBone | undefined {
  if (typeof value !== "string") return undefined;
  const migrated: string = Object.hasOwn(VRM0_THUMB_NAMES, value)
    ? VRM0_THUMB_NAMES[value]!
    : value;
  return Object.hasOwn(HUMANOID_BONES, migrated)
    ? (migrated as AutoMovieHumanoidBone)
    : undefined;
}
