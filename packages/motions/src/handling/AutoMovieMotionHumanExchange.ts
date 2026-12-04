import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanHandoverAction,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanReceive,
} from "@automovie/interface";

import { prepareDeclinedHandshake } from "../internal/partner-exchange/prepareDeclinedHandshake";
import { prepareRetainedHandover } from "../internal/partner-exchange/prepareRetainedHandover";
import { prepareRetainedReceive } from "../internal/partner-exchange/prepareRetainedReceive";

/** Action templates for offers made and declined between partners. */
export namespace AutoMovieMotionHumanExchange {
  /** Withdraw the offer on arrival or keep it out while the partner declines. */
  export type RetainedOutcome = Exclude<
    IAutoMovieMotionHumanHandover.Outcome,
    "transfer"
  >;

  /** The giver's prop, receiving grip and partner in a retained offer. */
  export type IHandOverParams = Omit<
    IAutoMovieMotionHumanHandoverAction.IParams,
    "outcome" | "mass"
  > & { outcome: RetainedOutcome };

  /** The offered prop, grip and giver in the same retained offer. */
  export type IReceiveParams = Omit<
    IAutoMovieMotionHumanReceive.IParams,
    "outcome" | "mass"
  > & { outcome: RetainedOutcome };

  /** One role of a declined handshake, with the same hand on both roles. */
  export type IHandshakeParams = Pick<
    IAutoMovieMotionHumanHandshake.IParams,
    "partner" | "hand"
  > & { outcome: "offer" | "refuse" };

  /**
   * Offer a prop already held in one hand and bring it back in that grip.
   *
   * Play with `receive` at the same start, naming the same prop, grip, hands
   * and outcome. The waist-height meeting fixes `offered`. In a withdrawal,
   * `offerEnd` coincides with `offered`. In a decline, the meeting's dwell
   * separates them. The return takes the approach's time. The prop turns
   * with the hand and stays in its grip through a cut to stand or walk after
   * `offerEnd`. The body keeps its entry support.
   *
   * @param context The occurrence and the prop already in the giving hand.
   * @returns The prepared offer, with the giver retaining custody.
   * @throws {AutoMovieMotionHumanRefusal} For a missing grip or held prop, a
   *   missing partner, or a meeting or offer beyond reach.
   * @mechanics delegated
   */
  export function handOver(
    context: IAutoMovieMotionHumanActionContext<IHandOverParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareRetainedHandover(context);
  }

  /**
   * Stop short of a withdrawn offer or leave the hand at rest in a decline.
   *
   * Play with `handOver` at the same start, naming its prop and free grip.
   * In a withdrawal, `stopped` is the shared offer second. The receiving
   * hand stops short by the custody command's `place.setback` and returns
   * empty. A decline stays on the entry pose through the shared clock.
   * Both outcomes preserve entry supports and leave the prop with the giver.
   *
   * @param context The occurrence and the giver's corresponding offer.
   * @returns The prepared receiving role, with `stopped` only for withdrawal.
   * @throws {AutoMovieMotionHumanRefusal} For a missing grip or partner, or
   *   a meeting or withdrawn reach beyond reach.
   * @mechanics delegated
   */
  export function receive(
    context: IAutoMovieMotionHumanActionContext<IReceiveParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareRetainedReceive(context);
  }

  /**
   * Offer an open hand to a partner who declines it, or play the refusal.
   *
   * Give both performers the same start and hand. The offerer's palm reaches
   * the waist-height meeting at `ready`, waits through the meeting's dwell
   * and returns from `relax`. The wrist is fitted with the fingers open. The arm
   * and fingers travel together from and back to the displayed entry, with
   * clearance keys fitted against the body and the other arm as entered.
   * The refuser keeps the entry pose on the same clock. Both leave their feet
   * or seat on the approach support. An early cut to stand withdraws the
   * reach before `ready`. Stand and walk are
   * available again from `relax`.
   *
   * @param context The occurrence, partner, hand and role of the refusal.
   * @returns The prepared role with `ready`, `relax` and no grip window.
   * @throws {AutoMovieMotionHumanRefusal} For a missing partner or a meeting
   *   or palm goal beyond reach from the entry support.
   * @mechanics delegated
   */
  export function handshake(
    context: IAutoMovieMotionHumanActionContext<IHandshakeParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareDeclinedHandshake(context);
  }
}
