import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStandingLegs } from "../../internal/foot-support/prepareStandingLegs";
import type { prepareGroundedBalance } from "./prepareGroundedBalance";

/*
 * What a brace's body posture reads and what it is.
 */
export namespace braceBody {
  /*
   * What a brace plan reads its body posture from.
   */
  export interface IScope {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The brace's seconds.
     */
    end: number;

    /*
     * The entry heading, degrees.
     */
    yaw: number;

    /*
     * The entry root.
     */
    start: IAutoMovieVector3;

    /*
     * The set root.
     */
    goal: IAutoMovieVector3;

    /*
     * The relaxed upright joints.
     */
    relaxed: IAutoMovieMotionHumanPosture["joints"];

    /*
     * The trunk's lean into the force, degrees.
     */
    lean: number;

    /*
     * The share of the lean along the heading.
     */
    bearing: number;

    /*
     * A foot's ankle and plant at a second.
     * Parameter side: The foot.
     * Parameter t: Seconds.
     * Returns: The ankle and whether it is planted.
     */
    footAt: Record<AutoMovieHumanSide, (t: number) => IFoot>;

    /*
     * The legs' goals on a root (`stand.prepareLegs`).
     */
    legsAt: ReturnType<ReturnType<typeof prepareStandingLegs>>;

    /*
     * The grounded balance's adjustment.
     */
    adjust: ReturnType<typeof prepareGroundedBalance>;

    /*
     * The grounded balance's window.
     */
    window: IAutoMovieMotionHumanBalance.Window;

    /*
     * When the stepping foot leaves and lands, seconds.
     */
    swing: { readonly start: number; readonly end: number };

    /*
     * The foot that steps back.
     */
    back: AutoMovieHumanSide;
  }

  /*
   * A foot's ankle and whether it is planted.
   */
  export interface IFoot {
    /*
     * The ankle, world metres.
     */
    ankle: IAutoMovieVector3;

    /*
     * Whether the foot is planted.
     */
    planted: boolean;
  }

  /*
   * The posture without its arms at a second.
   * Parameter t: Seconds.
   * Returns: The posture.
   */
  export type BodyAt = (t: number) => IAutoMovieMotionHumanPosture;
}
