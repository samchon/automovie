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
 */
export namespace IAutoMovieMotionHumanPickUp {
  /**
   * A place along a grip's band: the share of the band's length from its end
   * against the grip's wrapped axis (0) to its end along it (1), the middle
   * 0.5, so a long bar is taken where the act needs it (a vaulter's top hand on
   * the shaft).
   */
  export type Along = number;

  /** Parameters. */
  export interface IParams {
    /** The prop's subject id. */
    prop: string;

    /** The grip affordance's id. */
    handle: string;

    /**
     * Where along the grip's band the hand takes it
     * (`IAutoMovieMotionHumanPickUp.Along`); the band's middle when absent.
     */
    along?: IAutoMovieMotionHumanPickUp.Along;

    /** The grasping hand; the performer's dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * How far the prop rises after the grasp, metres; 0.1 when absent, about a
     * hand's breadth clear of the support. State 0 to take the grip in place, as a
     * second hand does on a prop the other hand holds.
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
