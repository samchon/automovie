/**
 * A follower whose value is a constant multiple of its leader's plus an
 * offset.
 */
export interface IAutoMovieJointCouplingRatio {
  /** The variant. */
  type: "ratio";

  /** The link whose joint leads. */
  leader: string;

  /** The follower's value over the leader's, any finite number. */
  ratio: number;

  /** Added to the scaled value, in the follower's unit; 0 when absent. */
  offset?: number;

  /**
   * Whether a pose may set the follower and derive the leader; false when
   * absent.
   */
  reversible?: boolean;
}
