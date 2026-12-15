/** Turn each chain's bones as the source's turn. */
export interface IAutoMovieCoreMotionRetargetChainsForward {
  /** Selects the forward operation. */
  type: "fk";

  /** The chains' names; every chain when absent. */
  chains?: readonly string[];
}
