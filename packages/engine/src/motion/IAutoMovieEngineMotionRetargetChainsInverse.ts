/** Bring each chain's tip to the source's, scaled by the chain's length. */
export interface IAutoMovieEngineMotionRetargetChainsInverse {
  /** Selects the inverse operation. */
  type: "ik";

  /** The chains' names. */
  chains: readonly string[];

  /** How far the tip is brought, 0 to 1; 1 when absent. */
  weight?: number;
}
