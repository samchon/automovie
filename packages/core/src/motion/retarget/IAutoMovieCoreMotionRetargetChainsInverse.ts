/** Bring each chain's tip to the source's, scaled by the chain's length. */
export interface IAutoMovieCoreMotionRetargetChainsInverse {
  /** Selects the inverse operation. */
  type: "ik";

  /** The chains' names. */
  chains: readonly string[];

  /**
   * How far the tip is brought, 0 to 1; 1 when absent.
   *
   * @minimum 0
   * @maximum 1
   */
  weight?: number;
}
