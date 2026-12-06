import type { IAutoMovieTransform } from "@automovie/interface";

/** The result of `pose` of `IPrepared`. */
export interface IArchetypeTowingPreparedPoseResult<Id extends string> {
  /** The trailer root's world placement. */
  placement: IAutoMovieTransform;

  /**
   * The steering and drawbar-hinge travels, in degrees, keyed by contact id;
   * empty for a tow with neither.
   */
  travels: Partial<Record<Id, number>>;
}
