import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { HUMANOID_ALIASES } from "./HUMANOID_ALIASES";

/**
 * Resolves glTF joint names through the supported humanoid aliases.
 *
 * Ignores case, separators and the Mixamo prefix. Supports Blender, Mixamo,
 * VRM-style names and Unreal spine chains. Hands map as single slots.
 */
export function humanoidBoneOfName(
  name: string,
): AutoMovieHumanoidBone | undefined {
  return HUMANOID_ALIASES.get(
    name
      .toLowerCase()
      .replace(/^mixamorig:?/u, "")
      .replace(/[\s_.:|-]/gu, ""),
  );
}
