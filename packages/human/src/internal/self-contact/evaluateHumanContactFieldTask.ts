import { AutoMovieCoreImplicitSkinning } from "@automovie/core";
import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanContactFieldTask } from "./IHumanContactFieldTask";

/**
 * Evaluate one region's HRBF implicit field fit from shared rest geometry.
 *
 * Shared by the synchronous in-process path and the CLI `worker_threads`
 * worker dispatch so 1-worker, N-worker and browser runs execute identical
 * floating-point operations.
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
