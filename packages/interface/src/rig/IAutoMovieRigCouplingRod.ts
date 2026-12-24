import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";
import type { IAutoMovieRigCouplingTie } from "./IAutoMovieRigCouplingTie";

/**
 * A slide that a crank drives through a rod.
 *
 * With the crank at the angle `t` from the line of the slide, the end of the rod lies at
 * `crank cos t + sqrt(rod² − (crank sin t − offset)²)` along it. The follower is that place
 * less the farthest one, so it is 0 at the dead centre and negative elsewhere. `t` counts so
 * that the leader has the value `dead` where crank and rod lie in one line.
 *
 * It is exact and smooth, where a table has a jump of speed at each row. At both dead centres
 * a turn of the crank does not move the slide, so the slide cannot turn the crank there.
 */
export interface IAutoMovieRigCouplingRod extends IAutoMovieRigCouplingTie {
  /** The variant. */
  readonly type: "rod";

  /** Id among the couplings. */
  readonly id: string;

  /** The coordinate that turns the crank, degrees. */
  readonly leader: IAutoMovieRigCoordinate;

  /** The coordinate that slides, metres. */
  readonly follower: IAutoMovieRigCoordinate;

  /**
   * Length of the crank, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly crank: number;

  /**
   * Length of the rod, metres. It is greater than `crank` and the size of `offset` together,
   * else the crank cannot go round.
   *
   * @exclusiveMinimum 0
   */
  readonly rod: number;

  /** Distance of the line of the slide from the axis of the crank, metres, toward 90 degrees of the crank. Absent, 0. */
  readonly offset?: number;

  /** Value of the leader at which the slide is farthest from the crank, degrees. Absent, 0. */
  readonly dead?: number;

  /**
   * States that what pushes the follower does not turn the crank, because the gear between
   * them bears it. Absent, it does.
   */
  readonly holds?: true;
}
