import type { IAutoMovieJointCouplingCrankSlider } from "./IAutoMovieJointCouplingCrankSlider";
import type { IAutoMovieJointCouplingRatio } from "./IAutoMovieJointCouplingRatio";
import type { IAutoMovieJointCouplingTable } from "./IAutoMovieJointCouplingTable";

/**
 * How one joint's value is set from another joint of the same rig: a constant
 * ratio, a table of the leader's values against the follower's, or a crank.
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
  | IAutoMovieJointCouplingRatio
  | IAutoMovieJointCouplingTable
  | IAutoMovieJointCouplingCrankSlider;

/** The variants of {@link IAutoMovieJointCoupling}. */
export namespace IAutoMovieJointCoupling {
  /** One leader and follower value pair, each in its joint's unit. */
  export interface IPoint {
    /** The leader's value. */
    leader: number;

    /** The follower's value. */
    follower: number;
  }
}
