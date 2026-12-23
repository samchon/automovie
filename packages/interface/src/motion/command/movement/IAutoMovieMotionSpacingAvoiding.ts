import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanResponse } from "../../human/templates/interaction/IAutoMovieMotionHumanResponse";
import type { IAutoMovieMotionHumanObstacle } from "../../human/templates/locomotion/IAutoMovieMotionHumanObstacle";
import type { IAutoMovieSteerCrowd } from "../../trajectory/IAutoMovieSteerCrowd";
import type { IAutoMovieMotionSpacingPace } from "./IAutoMovieMotionSpacingPace";
import type { IAutoMovieMotionSpacingWalker } from "./IAutoMovieMotionSpacingWalker";
import type { IAutoMovieMotionCourse } from "./IAutoMovieMotionCourse";
import type { IAutoMovieMotionMovementOccurrence } from "./IAutoMovieMotionMovementOccurrence";

/**
 * Performers on foot who head for their own goals and avoid one another and the
 * obstacles.
 *
 * Each takes the room of their shoulders' half breadth. Members who go together
 * keep their offsets in world axes and follow the first one's goals. A lasting
 * overlap is refused, with the ways up to it.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionSpacingAvoiding {
  /** Goals with avoidance. */
  readonly type: "avoiding";

  /**
   * The members.
   *
   * @minItems 1
   */
  readonly members: readonly IAutoMovieMotionSpacingAvoiding.IMember[];

  /** How fast they want to go. */
  readonly pace: IAutoMovieMotionSpacingPace;

  /** The film second they set out. */
  readonly start: number;

  /** The last film second, after `start`. */
  readonly end: number;

  /** Each member's delay after `start`; none when absent. */
  readonly latency?: IAutoMovieMotionHumanResponse.Latency;

  /**
   * Their flight, in which broken morale speeds them up, spreads their speeds
   * and draws them after one another, and overlapping bodies press and rub; they
   * are calm when absent.
   */
  readonly flight?: IAutoMovieSteerCrowd.IPanic;

  /** What they go round; nothing when absent. */
  readonly obstacles?: readonly IAutoMovieMotionSpacingAvoiding.IObstacle[];

  /** The subjects who go together, each in one set; none when absent. */
  readonly together?: readonly (readonly string[])[];
}

/** Named shapes of {@link IAutoMovieMotionSpacingAvoiding}. */
export namespace IAutoMovieMotionSpacingAvoiding {
  /** Footprints use local metres on a moving obstacle and world metres otherwise. */
  export interface IObstacle extends Omit<IAutoMovieMotionHumanObstacle, "motion"> {
    /** Film-clock root path or an existing placed movement. Omit for a fixed obstacle. */
    readonly motion?: IAutoMovieMotionCourse | IAutoMovieMotionMovementOccurrence;
  }

  /** One member and where they go. */
  export interface IMember extends IAutoMovieMotionSpacingWalker {
    /**
     * The goals in order, world metres.
     *
     * @minItems 1
     */
    readonly goals: readonly IAutoMovieVector3[];
  }
}
