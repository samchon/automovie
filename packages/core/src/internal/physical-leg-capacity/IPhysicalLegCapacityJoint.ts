import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import type { IPhysicalLegCapacityAxis } from "./IPhysicalLegCapacityAxis";

/** A leg joint's parent segment, frame and axes. */
export interface IPhysicalLegCapacityJoint {
  parent: number;
  frame: IAutoMoviePhysicalJoint["parentFrame"];
  axes: readonly IPhysicalLegCapacityAxis[];
}
