import type { IAutoMovieConstraintViolation } from "../validation/IAutoMovieConstraintViolation";

/** Staging contradicted the script or itself; nothing was composed. */
export interface IAutoMovieStagedSetFailure {
  /** Discriminator. */
  success: false;

  /** Every contradiction found, in check order, for the correction round. */
  violations: IAutoMovieConstraintViolation[];
}
