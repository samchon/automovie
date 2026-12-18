import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/** Whether a disk on the plan is clear of everything. */
export type TerrainClearance = (
  center: IAutoMoviePlanarPoint,
  radius: number,
) => boolean;
