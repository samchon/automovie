import type { IAutoMovieConstraintViolation } from "../validation/IAutoMovieConstraintViolation";

/**
 * The forge plan contradicted the script, or a rig failed validation; no
 * models were emitted.
 */
export interface IAutoMovieForgedCastFailure {
  /** Discriminator. */
  success: false;

  /**
   * Every violation found, with paths into the script (`$script.cast[i]`) or
   * the forge plan (`$input.entries[i]...`).
   */
  violations: IAutoMovieConstraintViolation[];
}
