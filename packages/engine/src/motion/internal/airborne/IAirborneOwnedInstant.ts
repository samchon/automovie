import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import type { IPreparedPhysicalInertiaFactor } from "../../../internal/physical-inertia/IPreparedPhysicalInertiaFactor";

/*
 * An instant a native history issued, with the factor of its own tensor.
 */
export interface IAirborneOwnedInstant
  extends IAutoMovieIntegrateAirborneRotation.IInstant {
  /*
   * The positive-definite factor of the tensor; absent where the tensor is not
   * positive definite and on an instant no native history issued.
   */
  readonly factor?: IPreparedPhysicalInertiaFactor | undefined;
}
