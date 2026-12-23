import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanGraspUse } from "../../hand/IAutoMovieMotionHumanGraspUse";

/**
 * Take a prop by one of its handles, lift it clear and bring it to a carry.
 *
 * The hand reaches the handle, closes on it at `gripClosed` and bears the load
 * before `liftOff`, as fingers do before an object leaves its support
 * (Johansson and Westling 1984, Exp. Brain Res. 56:550). The prop is clear at
 * `lifted` and at the carry at `upright`. The rest of the body helps when the arm
 * alone does not reach. The hand keeps the prop through later actions until one
 * sets it down or hands it over.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanPickUp {
  /** Parameters. */
  export interface IParams {
    /** The prop's subject id. */
    prop: string;

    /** The grip affordance's id. */
    handle: string;

    /**
     * Fraction along the grip band in the wrapped axis direction.
     *
     * Omission requests the midpoint.
     *
     * @minimum 0
     * @maximum 1
     */
    along?: number;

    /** The grasping hand; the performer's dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * Rise in metres after grasping.
     *
     * Zero requests a grip in place. Omission requests clearance of the support without a prescribed rise.
     *
     * @minimum 0
     */
    lift?: number;

    /**
     * What a tool is taken up for. The grasp must then also hold with the tool
     * presented ahead of the shoulder on the line the use names. The grasp is
     * chosen for the reach and the lift alone when absent.
     */
    use?: IAutoMovieMotionHumanGraspUse.IUse;
  }
}
