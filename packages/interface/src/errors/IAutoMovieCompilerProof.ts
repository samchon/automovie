/** The stated condition holds on the entire requested interval. */
export interface IAutoMovieCompilerProof {
  readonly type: "proof";

  /** Geometry covered by the proof. */
  readonly representation: "proxy" | "display" | "decoded";
}
