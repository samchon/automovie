import type { IAutoMovieMotionFrameTargetProportional as Proportional } from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

export function supportLength(
  value: number | Proportional.ILength | { stature: number },
  rig: IRig,
  id: string,
): number | undefined {
  if (typeof value === "number") return value;
  if ("stature" in value) return rig.stature === undefined ? undefined : rig.stature * value.stature;
  if ((value.person !== undefined && value.person !== id) || value.radii || value.factor) return undefined;
  let sum: number = value.metres ?? 0;
  for (const [name, share] of Object.entries(value.shares ?? {})) {
    const measure = rig.measures && [...rig.measures].find(([key]) => key === name);
    if (!measure) return undefined;
    sum += share * measure[1];
  }
  return sum;
}
