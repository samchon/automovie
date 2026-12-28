import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IHumanLidRig } from "../eye-rig/IHumanLidRig";
import type { listHumanLidShares } from "../eye-rig/listHumanLidShares";

/** Only a bound lid replaces its own side of a carried face motion. */
export function selectHumanJawFace(
  carried: readonly IAutoMovieMeshMorphTarget[],
  sides: readonly Pick<IHumanLidRig.ISide, "eye">[] | undefined,
  shares: ReturnType<typeof listHumanLidShares>,
): readonly IAutoMovieMeshMorphTarget[] {
  if (!sides?.length || !carried.length || !shares.length) return carried;
  const replaced = new Set<string>();
  for (const { eye } of sides) {
    const suffix = eye === "leftEye" ? "Left" : "Right";
    for (const [name] of shares) replaced.add(name + suffix);
  }
  return carried.filter(({ name }) => !replaced.has(name));
}
