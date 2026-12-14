import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import type { IPreparedPhysicalInertiaFactor } from "../../physical-inertia/IPreparedPhysicalInertiaFactor";

export interface IConstantFactor extends IPreparedPhysicalInertiaFactor {
  readonly producer: IAutoMovieIntegrateAirborneRotation.IHistory;
}
