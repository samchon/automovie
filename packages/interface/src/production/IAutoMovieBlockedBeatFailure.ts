import type { IAutoMovieConstraintViolation } from "../validation/IAutoMovieConstraintViolation";

/** The plan contradicted the script, the stage, or its own timeline. */
export interface IAutoMovieBlockedBeatFailure {
  /** Discriminator. */
  success: false;

  /** Every contradiction found, in check order, for the correction round. */
  violations: IAutoMovieConstraintViolation[];
}
