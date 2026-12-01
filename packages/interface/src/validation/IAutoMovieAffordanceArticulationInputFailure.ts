/** The `success: false` variant of `Input`. */
export interface IAutoMovieAffordanceArticulationInputFailure {
  /**
   * Admission failed; id/travel describe a rejected coordinate, not a usable
   * output.
   */
  success: false;

  /**
   * Original requested id for reference failure; otherwise the articulation
   * where range or coupling admission first failed.
   */
  id: string;

  /**
   * Rejected travel in this id's articulation units; reference failure
   * retains the original value and range failure may carry NaN or infinity.
   */
  travel: number;

  /**
   * Reference: absent/nonarticulating/cyclic chain; range: nonfinite or out
   * of bounds; follower: reverse input not permitted; inverse: no unique
   * legal upstream inverse.
   */
  kind: "reference" | "range" | "follower" | "inverse";

  /**
   * Immediate upstream follows.id for follower/inverse failures; absent for
   * reference and range failures.
   */
  leader?: string;
}
