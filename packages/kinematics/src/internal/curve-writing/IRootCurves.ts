import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Place and attitude of a root over one time, in the axes of what bears it. */
export interface IRootCurves {
  /** Its place, metres. */
  readonly place: IAutoMovieStagedCurve;

  /** Its attitude, four numbers. */
  readonly attitude: IAutoMovieStagedCurve;
}
