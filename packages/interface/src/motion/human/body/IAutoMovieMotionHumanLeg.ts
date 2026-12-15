import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanBody } from "./IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanFoot } from "../foot/IAutoMovieMotionHumanFoot";
import type { IAutoMovieMotionHumanPosture } from "../posture/IAutoMovieMotionHumanPosture";

/**
 * Leg primitives: a foot kept on the floor, and a foot lifted and set down
 * somewhere else.
 *
 * A foot is a placement of its ankle and its rotation, and
 * the leg is an effector goal solved by inverse kinematics. A planted foot
 * declares its toes' joint as the goal's contact, so where the ankle cannot
 * hold the foot flat the heel rises about the ball and the foot does not slide.
 * The knee bends over the foot: its hint is ahead of the knee's rest place
 * along the foot's own heading (Perry and Burnfield, Gait Analysis, 2nd ed.).
 */
export namespace IAutoMovieMotionHumanLeg {
  /**
   * A foot's placement as a frame of the action.
   *
   * @param posture The posture so far at this second.
   * @param t Seconds since the action's start.
   * @returns The placement, world frame.
   */
  export type Frame = (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement;

  /** One leg's movement. */
  export interface IPlace {
    /** The body. */
    body: IAutoMovieMotionHumanBody;

    /** The leg. */
    side: AutoMovieHumanSide;

    /** Seconds since the action's start from which the leg is written. */
    start: number;

    /** Seconds since the action's start until which the leg is written. */
    end: number;

    /** Where the foot is. */
    placement: IAutoMovieMotionHumanLeg.Frame;

    /**
     * Whether the foot bears on the floor.
     *
     * @param t Seconds since the action's start.
     * @returns `true` while it is planted.
     */
    planted(t: number): boolean;
  }
}
