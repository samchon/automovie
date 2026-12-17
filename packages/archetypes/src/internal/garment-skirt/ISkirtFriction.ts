import type { IAutoMovieGarmentWearer } from "@automovie/interface";

/** Friction data for a single time step, kept private until convergence. */
export interface ISkirtFriction {
  readonly coefficient: number;
  readonly distance: number;
  readonly start: Float64Array;
  readonly from: IAutoMovieGarmentWearer;
  readonly to: IAutoMovieGarmentWearer;
  /** Negative of the tangential force on each cloth particle, in newtons. */
  readonly gradient: Float64Array;
}
