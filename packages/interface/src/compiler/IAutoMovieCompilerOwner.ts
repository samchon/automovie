/** One named owner along a lexical scope path. */
export interface IAutoMovieCompilerOwner {
  /** Declaration tag, distinguishing same-named owners in different families. */
  readonly type: string;

  /** Entire authored id. Slashes within an id never divide scope segments. */
  readonly id: string;
}
