import type { IAutoMovieMotionFrameTargetProportional as Proportional } from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

export function supportLength(
  value: number | Proportional.ILength | { stature: number },
  rig: IRig,
  id: string,
): number | undefined {
  if (typeof value === "number") return value;
  if ("stature" in value)
    return rig.stature === undefined ? undefined : rig.stature * value.stature;
  if (
    (value.person !== undefined &&
    value.person !== id) ||
    value.radii ||
    value.factor
  )
    return undefined;
  let sum: number = value.metres ?? 0;
  const shares = value.shares;
  if (shares) for (const name of Object.keys(shares) as (keyof typeof shares)[]) {
    const share = shares[name];
    if (share === undefined || share === 0) continue;
    const measure = rig.measures?.get(name);
    if (measure === undefined) return undefined;
    sum += share * measure;
  }
  return sum;
}
