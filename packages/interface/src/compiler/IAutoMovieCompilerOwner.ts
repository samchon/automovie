/** One named owner along a lexical scope path. */
export interface IAutoMovieCompilerOwner {
  /** Declaration tag (including `"part-model"` and sub-owner kinds), distinguishing same-named owners across families. */
  readonly type: string;

  /** Entire authored id. Slashes within an id never divide scope segments. */
  readonly id: string;
}
