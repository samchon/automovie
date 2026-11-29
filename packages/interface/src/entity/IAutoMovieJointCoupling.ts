/**
 * How one joint's value is set from another joint of the same rig: a constant
 * ratio, or a table of the leader's values against the follower's.
 *
 * This is the rig-level form of URDF's `<mimic>` and OpenSim's coordinate
 * coupler: a pedal kept level on its crank (ratio -1), the equine reciprocal
 * apparatus flexing the hock with the stifle, a car's knuckles following its
 * steering column (a table per side), an umbrella's ribs following its runner,
 * a pair of scissors' second blade. `leader` names the link whose joint leads.
 * Couplings resolve before any spatial transform, in dependency order; a cycle
 * of couplings is refused by engine admission. Values use each joint's own
 * unit. With `reversible: true` a pose may set the follower instead, and the
 * leader is derived; that needs a nonzero ratio or strictly monotone table
 * outputs.
 */
export type IAutoMovieJointCoupling =
  | IAutoMovieJointCoupling.IRatio
  | IAutoMovieJointCoupling.ITable;

/** The variants of {@link IAutoMovieJointCoupling}. */
export namespace IAutoMovieJointCoupling {
  /**
   * A follower whose value is a constant multiple of its leader's plus an
   * offset.
   */
  export interface IRatio {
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

  /** A follower interpolated linearly from a table of leader values. */
  export interface ITable {
    /** The variant. */
    type: "table";

    /** The link whose joint leads. */
    leader: string;

    /**
     * At least two points with `leader` strictly increasing over the leader's
     * whole range. Between points the follower is interpolated linearly. The
     * table need not be monotone: a pistol's hammer falls as its slide
     * returns.
     */
    points: IPoint[];

    /**
     * Whether a pose may set the follower and derive the leader; false when
     * absent.
     */
    reversible?: boolean;
  }

  /** One leader and follower value pair, each in its joint's unit. */
  export interface IPoint {
    /** The leader's value. */
    leader: number;

    /** The follower's value. */
    follower: number;
  }
}
