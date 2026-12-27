import type { IAutoMovieGroundQueryPoint } from "@automovie/interface";

import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";

/**
 * Prepare the ground under a point of a list of surfaces: the topmost one at or below the
 * height from which the point asks, and the first of several at one height.
 */
export function prepareGroundUnder(
  surfaces: readonly {
    readonly contains: (point: IAutoMovieGroundQueryPoint) => boolean;
    readonly height: (x: number, z: number) => number;
  }[],
): (
  point: IAutoMovieGroundQueryPoint,
) => { readonly index: number; readonly height: number } | null {
  return (point) => {
    const { x, z, below } = point;
    let best: { readonly index: number; readonly height: number } | null = null;
    for (const [index, surface] of surfaces.entries()) {
      if (!surface.contains(point)) continue;
      const height: number = surface.height(x, z);
      if (best !== null && height <= best.height) continue;
      // What stands on a surface may state its height with another rounding.
      if (
        below !== undefined &&
        height > below + placeWeldDistance([{ x, y: height, z }])
      )
        continue;
      best = { index, height };
    }
    return best;
  };
}
