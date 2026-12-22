/**
 * Consecutive columns of a group's slopes. They read one weighted sum of
 * blocks, all of one size, such as the pose that a curve has at an instant.
 */
export interface IConstrainedPart {
  readonly size: number;
  /** The blocks of the sum. Without one the columns stay as they are, and the rows read them as given. */
  readonly terms: readonly IConstrainedPart.ITerm[];
}

/** Companion types of {@link IConstrainedPart}. */
export namespace IConstrainedPart {
  export interface ITerm {
    /** The block, at most once in a part. */
    readonly block: number;
    readonly weight: number;
  }
}
