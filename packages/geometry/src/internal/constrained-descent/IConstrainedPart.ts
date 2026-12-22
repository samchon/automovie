/**
 * Consecutive columns of a group's slopes. They read one weighted sum of
 * blocks, all of one size, such as the pose that a spline has at an instant.
 */
export type IConstrainedPart = readonly IConstrainedPart.ITerm[];

/** Companion types of {@link IConstrainedPart}. */
export namespace IConstrainedPart {
  export interface ITerm {
    /** The block, at most once in a part. */
    readonly block: number;
    readonly weight: number;
  }
}
