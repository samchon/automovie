import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IArmourProfileCell } from "./IArmourProfileCell";

/*
 * Formula-defined convex wall cells; the shared core alone realizes their
 * hulls.
 */
/**
 * A panel whose six bounds come from the shared profile's boundaries.
 */
export function boxArmourCell(
  id: string,
  low: IAutoMovieVector3,
  high: IAutoMovieVector3,
): IArmourProfileCell {
  for (const axis of ["x", "y", "z"] as const)
    if (low[axis] >= high[axis])
      throw new RangeError(`Armour ${id} requires a positive panel`);
  const points: IAutoMovieVector3[] = [];
  for (const x of [low.x, high.x])
    for (const y of [low.y, high.y])
      for (const z of [low.z, high.z]) points.push({ x, y, z });
  return { id, points };
}
