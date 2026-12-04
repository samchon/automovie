import type { IMound } from "./IMound";
import { sum } from "./sum";

export function volume(mound: IMound): number {
  const total: number = sum(mound.radii);
  for (const x of [mound.radii.medial, mound.radii.lateral, mound.radii.inferior, mound.projection])
    if (x <= 0) throw new Error("mound law: every radius and the projection must be positive");
  if (mound.projection > (2 * total) / 3) throw new Error("mound law: a projection past two thirds of the radii's sum is outside the volume formula's range");
  return (Math.PI / 3) * mound.projection ** 2 * (total - mound.projection);
}
