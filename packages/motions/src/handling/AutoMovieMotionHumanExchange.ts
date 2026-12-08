import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanHandoverAction,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanReceive,
} from "@automovie/interface";

import { prepareClaspedHandshake } from "../internal/partner-exchange/prepareClaspedHandshake";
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

  /**
   * One role of a handshake, with the same hand on both roles: a shake when
   * `outcome` is absent, or one side of a declined offer.
   */
  export type IHandshakeParams = Pick<
    IAutoMovieMotionHumanHandshake.IParams,
    "partner" | "hand" | "count" | "outcome"
  >;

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
   * Shake hands with a partner, or offer a hand the partner declines.
   *
   * A shake (`outcome` absent or `shake`, on both partners): both palms reach
   * the shared waist-height meeting by `ready`, also named `clasp` and
   * `gripClosed`, as the digits close on each other's hand to the pair's
   * fitted clasp (`AutoMovieMotionHumanMeeting.clasp`). The clasped hands
   * pump `count` whole cycles (2 when absent) of the meeting's amplitude over
   * the meeting's dwell, starting and stopping at rest, and open again by
   * `relax`, also named `shakeEnd` and `release`, before the arms retrace to
   * the entry. The pumps share the meeting's seeded 1.5 to 2.5 s dwell, so
   * five pumps over 2 s run near the 2.43 Hz of a greeting handshake (Tagne
   * et al. 2016). The partner's actions must be placed first, as
   * `AutoMovieMotionHumanChain.pair` arranges.
   *
   * A declined offer (`offer` against `refuse`): give both performers the
   * same start and hand. The offerer's palm reaches
   * the waist-height meeting at `ready`, waits through the meeting's dwell
   * and returns from `relax`. The wrist is fitted with the fingers open. The arm
   * and fingers travel together from and back to the displayed entry, with
   * clearance keys fitted against the body and the other arm as entered.
   * The refuser keeps the entry pose on the same clock. Both leave their feet
   * or seat on the approach support. An early cut to stand withdraws the
   * reach before `ready`. Stand and walk are
   * available again from `relax`.
   *
   * @param context The occurrence, partner, hand, pump count and outcome.
   * @returns The prepared role with `ready` and `relax`; a shake adds `clasp`,
   *   `gripClosed`, `shakeEnd` and `release`.
   * @throws {AutoMovieMotionHumanRefusal} For a missing partner or a meeting
   *   or palm goal beyond reach from the entry support; for a shake, a
   *   partner whose placed posture cannot be read (axis `partner`), a pump
   *   count that is not a whole number of at least 1 (axis
   *   `clasp.pump.count`) or a pump beyond reach (axis `clasp.pump.amplitude`).
   * @mechanics delegated
   */
  export function handshake(
    context: IAutoMovieMotionHumanActionContext<IHandshakeParams>,
  ): IAutoMovieMotionHumanPrepared {
    return (context.params.outcome ?? "shake") === "shake"
      ? prepareClaspedHandshake(context)
      : prepareDeclinedHandshake(context);
  }
}
