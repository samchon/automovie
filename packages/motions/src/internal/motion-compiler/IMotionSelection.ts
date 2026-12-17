/** One closed selection and the unconditional reads it exposes to callers. */
export interface IMotionSelection {
  readonly order: readonly number[];
  readonly reads?: ReadonlySet<string>;
  /** Scalar ports needed by another direct call, even when unpublished. */
  readonly forwarded?: ReadonlySet<number>;
}
