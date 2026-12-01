import type { IAutoMovieVector3 } from "@automovie/interface";

import type { physicalInertiaFactor } from "../../../physics/internal/physicalInertiaFactor";

/*
 * A second's relative momentum and positive-definite tensor factorisation,
 * read without issuing an instant.
 */
export interface IAirborneFactorReading {
  type: "factor";

  /*
   * The relative angular momentum in the root frame, kg m²/s.
   */
  relative: IAutoMovieVector3;

  /*
   * The tensor's factorisation.
   */
  factor: physicalInertiaFactor.IPrepared;
}
