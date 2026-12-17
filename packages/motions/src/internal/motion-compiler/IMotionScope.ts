/** A linked invocation path, materialized only for a consumer or a finding. */
export interface IMotionScope {
  /**
   * Root ordinal.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly root: number;
  /** Enclosing invocation, absent at the root. */
  readonly parent?: IMotionScope;
  /**
   * Calling slot in the parent.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly slot?: number;
  /**
   * Chosen arm ordinal.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly branch?: number;
  /**
   * Zero-based repetition ordinal.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly iteration?: number;
}
