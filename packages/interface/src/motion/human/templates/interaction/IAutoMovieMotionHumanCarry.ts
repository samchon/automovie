import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanPace } from "../../locomotion/IAutoMovieMotionHumanPace";
import type { IAutoMovieMotionHumanCarryPlaceResultValue } from "./IAutoMovieMotionHumanCarryPlaceResultValue";

/**
 * Walking to a floor point while carrying a load or pushing a wheeled one: a
 * bag in one hand, a box in both hands before the body, a child on the hip, or
 * a cart or stroller pushed by its handle.
 *
 * Enter with the hands on the load. They keep it through the walk and after it.
 *
 * - `oneHand`: the arm hangs straight with the hand closed on the handle, and
 *   the trunk leans away from the load (Zhang, Ye and Wang 2010, Comput Methods
 *   Biomech Biomed Engin 13:339).
 * - `twoHands`: the box is held at waist height before the hips, and the trunk
 *   leans back (Chaffin et al. 2006's front load).
 * - `hip`: the palm lies under the child's seat, beside the thigh, and the trunk
 *   leans to the other side.
 * - `push`: both hands stay on the handle and the body leans into the push. A
 *   handle at the elbow's height suits it (Hoozemans et al. 1998).
 *
 * Events: `held` once the load is where it is carried, and the walk's own.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanCarry {
  /** Parameters. */
  export type IParams = IOneHand | ITwoHands;

  /** The walk and the load's mass. */
  export interface IWalk {
    /** The floor point walked to, world metres. */
    to: IAutoMovieVector3;

    /** The load: a prop the hands hold at entry. */
    prop: string;

    /**
     * The load's mass as a share of the body's, in [0, 0.25]; 0.1 when absent.
     * For `push`, what lies on the cart.
     *
     * @minimum 0
     * @maximum 0.25
     */
    load?: number;

    /**
     * The walk's speed; the body's own preferred walk when absent. A held load
     * slows it as measured.
     */
    pace?: IAutoMovieMotionHumanPace;

    /**
     * How the walk is performed, read as the walk reads it
     * (`IAutoMovieMotionHumanWalkParams.manner`); neutral when absent.
     */
    manner?: IAutoMovieMotionManner;
  }

  /** A bag in one hand, or a child on one hip. */
  export interface IOneHand extends IWalk {
    /** How the load is held. */
    kind: "oneHand" | "hip";

    /** The hand that holds it, and the hip a child sits on. */
    hand: AutoMovieHumanSide;
  }

  /** A box before the body, or a wheeled load. */
  export interface ITwoHands extends IWalk {
    /** How the load is held. */
    kind: "twoHands" | "push";

    /** The load's site the left hand holds. */
    leftSite: string;

    /** The load's site the right hand holds. */
    rightSite: string;
  }

  /**
   * How the load is held: in one hand, in both hands, on the hip, or pushed on
   * wheels.
   */
  export type How = IParams["kind"];

  /**
   * A hand's hold place in the performer's moving floor frame. Result returned
   * by carry.place. The point and the outward normal of the place, world, or
   * undefined for a free hand.
   */
  export type IPlaceResult =
    | IAutoMovieMotionHumanCarryPlaceResultValue
    | undefined;
}
