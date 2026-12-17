import { AutoMovieCoreImplicitSkinning } from "@automovie/core";
import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanContactFieldTask } from "./IHumanContactFieldTask";

/**
 * Evaluate one region's HRBF implicit field fit from shared rest geometry.
 */
export function evaluateHumanContactFieldTask(
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
  task: IHumanContactFieldTask,
): IAutoMovieImplicitRegion | null {
  return AutoMovieCoreImplicitSkinning.fitRegion(
    positions,
    normals,
    task.vertices,
    task.segment,
    task.joined,
    task.samples,
  );
}
