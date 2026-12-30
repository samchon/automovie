import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";
import type { IAutoMovieStagingMoment } from "../term/IAutoMovieStagingMoment";
import type { IAutoMovieStagingAim } from "./IAutoMovieStagingAim";
import type { IAutoMovieStagingApproach } from "./IAutoMovieStagingApproach";

/**
 * A wish that gives way to stronger ones.
 *
 * A target on another body is where that body is at that second, so its author
 * names the target and never the place. When the other body moves otherwise, the
 * place follows.
 *
 * A wish for the attitude of a part, such as one that leans while another part
 * touches something, is a goal of a weaker rank whose place is open. It stands beside
 * the touch at the same moment and gives way to it.
 *
 * On a body that nothing leads, a wish for a place, a height or a direction belongs to
 * the last moment that set the body free. The speed with which it leaves there is found
 * from it, and with it the speed of what strikes it. A `velocity` that is stated beside
 * it for the same moment, of either of them, is a conflict. The size of a speed alone is
 * none, since it decides how long the way through the air lasts.
 *
 * What is missing is part of the report, at the moment where it is greatest. A
 * goal that is missed is never reported as met.
 */
export interface IAutoMovieStagingGoal
  extends IAutoMovieCompilerNode, IAutoMovieStagingStatement.IWish {
  /** The variant. */
  readonly type: "goal";

  /** When it is wanted. */
  readonly when: IAutoMovieStagingMoment | IAutoMovieStagingGoal.IInterval;

  /** What is wanted. */
  readonly aim: IAutoMovieStagingAim;

  /**
   * How the coordinates come to it. Absent, they go together from the last moment
   * at which another statement decided them.
   */
  readonly approach?: IAutoMovieStagingGoal.IApproach;

  /**
   * Coordinates that may move for it. Absent, all that move the wanted frame. The
   * body that carries a target does not come along for it. For a wish on a
   * measure, all that change the measure.
   */
  readonly by?: readonly IAutoMovieCoordinateReference[];

  /**
   * Ids of bodies whose root may move for it. Absent, those whose root moves the
   * wanted frame and that nothing else places.
   */
  readonly roots?: readonly string[];

  /**
   * Whether the wish is a demand. A demand that is missed makes the compilation
   * fail with its finding. Absent or false, the miss is only reported.
   */
  readonly required?: boolean;
}
export namespace IAutoMovieStagingGoal {
  /** A common departure that may coincide with the goal. */
  export interface IApproach extends IAutoMovieStagingApproach {
    /**
     * Omit the approach if its explicit departure and the goal coincide
     * by name, stated second or exact zero durations. Omitted, or without
     * an explicit departure, the approach applies as written.
     */
    readonly omitAtArrival?: true;
  }

  /** An arrival followed by a stay. */
  export interface IInterval extends IAutoMovieStagingInterval {
    /**
     * Use a single goal at arrival if both ends name the same moment, state the
     * same second or are tied by exact zero durations. When an event fixes an
     * end, compare the two planned seconds once the event occurs. A cancellation
     * alone cannot create a goal. The ordinary moment side applies. Omitted,
     * the interval still needs time. An open end never opts in.
     */
    readonly atCoincidence?: "moment";
  }
}
