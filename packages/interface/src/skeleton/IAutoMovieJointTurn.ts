import type { AutoMovieClinicalAxis } from "../pose/AutoMovieClinicalAxis";
import type { AutoMovieHumanoidBone } from "./AutoMovieHumanoidBone";

/**
 * An angle of a joint that comes with another angle of the same joint.
 *
 * It serves a pose that leaves this angle open: the joint then takes the angle
 * of the rows. A pose that states it keeps it.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then `bone`, `axis` and `by` name
 *   two coordinates.
 */
export interface IAutoMovieJointTurn {
  /** The joint. */
  bone: AutoMovieHumanoidBone;

  /** Which of its angles comes along. */
  axis: AutoMovieClinicalAxis;

  /** The angle that leads. Never `axis`. */
  by: AutoMovieClinicalAxis;

  /**
   * The angle that comes with each leading one, `at` rising. Between two rows it
   * runs straight, and beyond both ends it stays level.
   *
   * @minItems 1
   */
  rows: IAutoMovieJointTurn.IRow[];
}
export namespace IAutoMovieJointTurn {
  /** One pair of angles. */
  export interface IRow {
    /** The leading angle, in degrees. */
    at: number;

    /** The angle that comes with it, in degrees. */
    turn: number;
  }
}
