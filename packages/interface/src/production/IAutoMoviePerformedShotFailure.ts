import type { IAutoMovieConstraintViolation } from "../validation/IAutoMovieConstraintViolation";

/**
 * The action list contradicted the staged world, blocking or runtime
 * capabilities, or a compiled clip broke its rig's range of motion; no shot
 * was assembled. The list holds every violation of the first gate group that
 * failed; later gates did not run.
 */
export interface IAutoMoviePerformedShotFailure {
  /** Discriminator. */
  success: false;

  /**
   * Every violation of the failing gate group, with paths into the
   * performance input (`$input...`) or a synthesized clip
   * (`$compiled["<node>"]...`).
   */
  violations: IAutoMovieConstraintViolation[];
}
