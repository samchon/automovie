import type { IAutoMovieRigComfort } from "./IAutoMovieRigComfort";
import type { IAutoMovieRigPassive } from "./IAutoMovieRigPassive";
import type { IAutoMovieRigRange } from "./IAutoMovieRigRange";
import type { IAutoMovieRigRangeBy } from "./IAutoMovieRigRangeBy";
import type { IAutoMovieRigStrength } from "./IAutoMovieRigStrength";

/**
 * What one coordinate may do and what it costs.
 *
 * Values are degrees for a turn and metres for a slide. Forces are newton
 * metres for a turn and newtons for a slide.
 */
export interface IAutoMovieRigFreedom {
  /**
   * Admitted values. `null` states that there is no bound: a turn goes round and
   * round, and a slide goes on. Equal bounds lock the coordinate.
   */
  readonly range: IAutoMovieRigRange | null;

  /**
   * Narrower ranges at values of another coordinate, such as a turn that reaches
   * further while its neighbour is bent. `range` encloses them all. Absent,
   * `range` holds everywhere.
   */
  readonly rangeBy?: IAutoMovieRigRangeBy;

  /** The value taken when nothing else asks for one. */
  readonly rest: number;

  /**
   * How unwelcome its values are to the body. Absent, only the distance from
   * `rest` counts.
   */
  readonly comfort?: IAutoMovieRigComfort;

  /**
   * Moment per radian, or force per metre, that draws it back to `rest`, as a
   * spring does. Loose parts and pushes read it. It says nothing of what the body
   * likes, which is `comfort`. Absent, it is unknown, and a solve that needs it
   * takes 0 and warns.
   *
   * @minimum 0
   */
  readonly stiffness?: number;

  /**
   * Moment per radian per second, or force per metre per second, that resists
   * its motion. Absent, it is unknown.
   *
   * @minimum 0
   */
  readonly damping?: number;

  /**
   * Moment or force below which it does not start to move by itself. Absent, it
   * is unknown.
   *
   * @minimum 0
   */
  readonly friction?: number;

  /**
   * What it does without a drive as a test measured it, for a push that does not grow
   * evenly. It adds to `stiffness`, `damping` and `friction`. Absent, nothing more.
   */
  readonly passive?: IAutoMovieRigPassive;

  /**
   * Greatest speed, per second. Absent, no limit is stated and none is assumed.
   *
   * @exclusiveMinimum 0
   */
  readonly speed?: number;

  /**
   * Greatest acceleration, per second squared. Absent, no limit is stated and
   * none is assumed.
   *
   * @exclusiveMinimum 0
   */
  readonly acceleration?: number;

  /**
   * What it can exert. Absent, it is unknown: motions are solved without it,
   * and a question about effort is answered as undecided.
   */
  readonly strength?: IAutoMovieRigStrength;
}
