import type { IAutoMovieConstraintViolation } from "../validation/IAutoMovieConstraintViolation";

/** At least one gate failed; no sequence was emitted. */
export interface IAutoMovieCutFailure {
  /** Discriminator. */
  success: false;

  /**
   * Every violation found, each with a path into the edit plan
   * (`$input.entries[i]...`, `$input.requiredEvents[i]...` or
   * `$input.requiredPropContinuity[i]...`) or the shot list
   * (`$shots[i]...`).
   */
  violations: IAutoMovieConstraintViolation[];
}
