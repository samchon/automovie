/** A present input field. Its value may itself be undefined. */
export interface IAutoMovieCompilerField<Value> {
  /** Frozen value read at this request's revision. */
  readonly value: Value;
}
