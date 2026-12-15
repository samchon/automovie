import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanHandover } from "./IAutoMovieMotionHumanHandover";

/**
 * The giver's authored parameters for offering a held prop to a receiver.
 * handOver.plan resolves both performers and the prop through the action
 * context, obtains their shared meeting, and releases the giver's grip only
 * after the receiver's grip closes for a transfer. Withdraw and decline keep
 * the prop with the giver: its grip lasts through the action and a hold carries
 * the prop into the giver's next action. The law publishes `offered`, then
 * `offerEnd` as the giver's hold at the handover point ends, and `release` at
 * that instant in a transfer only. The law checks the named grip and the
 * physical reach of the two bodies.
 */
export namespace IAutoMovieMotionHumanHandoverAction {
  /**
   * Parameters passed by AutoMovieMotionHumanChain.handOver to the giver's
   * handOver law.
   */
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
