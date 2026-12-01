import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * One declared self-contact's film window and unordered bone pairs. A missing
 * depth skips the pairs; a supplied depth keeps their original measured excess
 * only beyond that allowance.
 */
export interface IAutoMovieMotionHumanAuditExemption {
  /*
   * Whether it holds a film second.
   */
  holds: (t: number) => boolean;

  /*
   * The unordered bone pairs.
   */
  pairs: readonly IAutoMovieMotionHumanAuditExemption.Pair[];

  /*
   * Allowed excess depth, metres; absent to skip these pairs altogether.
   */
  depth?: number;
}

/*
 * Companion types of IAutoMovieMotionHumanAuditExemption.
 */
export namespace IAutoMovieMotionHumanAuditExemption {
  /*
   * Two bones in either order.
   */
  export type Pair = readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone];
}
