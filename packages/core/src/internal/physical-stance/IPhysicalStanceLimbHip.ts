import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalStanceLimbHipAxis } from "./IPhysicalStanceLimbHipAxis";

/** A stance limb's hip at one moment: its world centre in metres and axes. */
export interface IPhysicalStanceLimbHip {
  pivot: IAutoMovieVector3;
  axes: readonly IPhysicalStanceLimbHipAxis[];
}
