/** Turn each chain's bones as the source's turn. */
export interface IAutoMovieEngineMotionRetargetChainsForward {
  /** Selects the forward operation. */
  type: "fk";

  /** The chains' names; every chain when absent. */
  chains?: readonly string[];
}
