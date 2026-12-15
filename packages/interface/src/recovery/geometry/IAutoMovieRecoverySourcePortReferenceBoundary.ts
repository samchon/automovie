/** A caller-named boundary observation. */
export interface IAutoMovieRecoverySourcePortReferenceBoundary {
  /**
   * Caller-defined boundary observation without a saved curve or contact
   * index.
   */
  kind: "boundary";

  /** Caller-assigned name of the observed boundary. */
  name: string;
}
