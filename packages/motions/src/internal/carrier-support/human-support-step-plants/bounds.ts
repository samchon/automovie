import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBounds } from "./IBounds";
import type { ISurface as IHumanSupportStepPlantsSurface } from "./ISurface";
import { local } from "./local";

/** A sole's extent in a surface's horizontal frame. */
export function bounds(
  surface: IHumanSupportStepPlantsSurface,
  sole: readonly IAutoMovieVector3[],
): IBounds {
  let left: number = Infinity;
  let right: number = -Infinity;
  let back: number = Infinity;
  let front: number = -Infinity;
  for (const point of sole) {
    const at: IAutoMovieVector3 = local(surface, point);
    left = Math.min(left, at.x);
    right = Math.max(right, at.x);
    back = Math.min(back, at.z);
    front = Math.max(front, at.z);
  }
  return { left, right, back, front };
}
