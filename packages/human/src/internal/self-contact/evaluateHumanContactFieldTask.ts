import { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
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
  return AutoMovieGeometryImplicitSkinning.fitRegion(
    positions,
    normals,
    task.vertices,
    task.segment,
    task.joined,
    task.samples,
    CUT,
  );
}

/** Share of its bone that a region gives up at a joint. Vaillant et al. 2013, section 4.1, `h = 0.05`. */
const CUT: number = 0.05;
