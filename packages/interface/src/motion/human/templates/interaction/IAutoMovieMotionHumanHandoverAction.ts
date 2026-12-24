import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanHandover } from "./IAutoMovieMotionHumanHandover";

/**
 * The giver's authored parameters for offering a held prop to a receiver.
 * In a transfer the giver lets go only after the receiver's grip has closed.
 * Withdraw and decline keep the prop with the giver into the next action. The
 * giver publishes `offered`, then `offerEnd` as the hold at the meeting ends,
 * and `release` at that instant in a transfer only.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanHandoverAction {
  /** Parameters. */
  export interface IParams {
    /** Subject identifier of the prop already held by the giver on entry. */
    prop: string;

    /** Subject identifier of the receiving performer in the performance. */
    to: string;

    /** Grip affordance on the held prop that the receiver will take. */
    handle: string;

    /** Giver's holding hand; the giver's dominant hand when omitted. */
    hand?: AutoMovieHumanSide;

    /** Receiver's taking hand; the receiver's dominant hand when omitted. */
    receiverHand?: AutoMovieHumanSide;

    /**
     * Prop mass in kilograms used by the shared transfer timing; 0.09 when
     * omitted.
     */
    mass?: number;

    /** Transfer, withdraw or decline; a transfer is planned when omitted. */
    outcome?: IAutoMovieMotionHumanHandover.Outcome;
  }
}
