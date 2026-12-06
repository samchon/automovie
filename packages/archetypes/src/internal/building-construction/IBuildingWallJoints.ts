import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBuildingWallTrim } from "./IBuildingWallTrim";

/**
 * The walls' junctions on one storey: each wall's trim and each junction's
 * outline in plan.
 */
export interface IBuildingWallJoints {
  trims: (IBuildingWallTrim | undefined)[];
  hulls: { key: string; hull: IAutoMovieVector3[] }[];
}
