import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanHandoverAction,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanReceive,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanMeeting } from "../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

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
    const { prop, to, handle, outcome }: IHandOverParams = context.params;
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    const meeting: IAutoMovieMotionHumanMeeting.IShared = retainedMeeting(
      context,
      prop,
      handle,
      { name: "giver", subject: context.subject, side },
      {
        name: "receiver",
        subject: to,
        side: context.params.receiverHand ?? "right",
      },
    );
    const phases: IAutoMovieMotionHumanPhases<RetainedInstant> =
      retainedPhases(context, meeting, outcome, {
        contact: "offered",
        release: "offerEnd",
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      family: "handOver",
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.give(context, {
          phases,
          prop,
          side,
          meeting,
          outcome,
        }),
      ],
      decisive: "offered",
      interrupts: RETAINED_OFFER_CUTS,
    });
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
    const { prop, partner, handle, outcome }: IReceiveParams = context.params;
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    const meeting: IAutoMovieMotionHumanMeeting.IShared = retainedMeeting(
      context,
      prop,
      handle,
      {
        name: "giver",
        subject: partner,
        side: context.params.giverHand ?? "right",
      },
      { name: "receiver", subject: context.subject, side },
    );
    const phases: IAutoMovieMotionHumanPhases<RetainedInstant> =
      retainedPhases(
        context,
        meeting,
        outcome,
        outcome === "withdraw" ? { contact: "stopped" } : {},
      );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      family: "receive",
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.receive(context, {
          phases,
          prop,
          site: handle,
          side,
          meeting,
          outcome,
        }),
      ],
      interrupts: EMPTY_HAND_CUTS,
    });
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
    const { partner, outcome }: IHandshakeParams = context.params;
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    const offers: boolean = outcome === "offer";
    const meeting: IAutoMovieMotionHumanMeeting.IShared =
      AutoMovieMotionHumanMeeting.share(context, {
        kind: "handshake",
        roles: [
          {
            name: "initiator",
            subject: offers ? context.subject : partner,
            side,
          },
          {
            name: "responder",
            subject: offers ? partner : context.subject,
            side,
          },
        ],
      });
    const phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "ready" | "relax" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "approach", length: meeting.time, fixed: true, event: false },
          {
            name: "ready",
            length: AutoMovieMotionHumanMeeting.dwell(meeting),
            fixed: true,
          },
          { name: "relax", length: meeting.time, fixed: true },
        ],
      });
    // Joint tracks take over the offering arm. Release its entry bearings.
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      family: "handshake",
      phases,
      base: AutoMovieMotionHumanBase.entered(context, {
        phases,
        ...(offers ? { releaseArm: side } : {}),
      }),
      parts: offers
        ? [
            AutoMovieMotionHumanReach.openPalmReturn(context, {
              side,
              phases,
              time: "ready",
              holdEnd: "relax",
              frame: meeting.frames.initiator!,
            }),
          ]
        : [],
      interrupts: HANDSHAKE_CUTS,
    });
  }
}

type RetainedCue = "offered" | "offerEnd" | "stopped";
type RetainedInstant = "start" | "approach" | "contact" | "release" | "end" | RetainedCue;

/** Keep the giving and receiving cues on the same meeting clock. */
function retainedPhases(
  context: IAutoMovieMotionHumanActionContext,
  meeting: IAutoMovieMotionHumanMeeting.IShared,
  outcome: AutoMovieMotionHumanExchange.RetainedOutcome,
  names: Readonly<Partial<Record<"contact" | "release", RetainedCue>>>,
): IAutoMovieMotionHumanPhases<RetainedInstant> {
  return AutoMovieMotionHumanPhases.sequence<"approach" | "contact" | "release", RetainedCue>(
    context,
    {
      phases: [
        { name: "approach", length: meeting.time, fixed: true, event: false },
        {
          name: "contact",
          length: outcome === "withdraw"
            ? 0
            : AutoMovieMotionHumanMeeting.dwell(meeting),
          fixed: true,
          event: false,
        },
        { name: "release", length: meeting.time, fixed: true, event: false },
      ],
      names,
    },
  );
}

/** Validate the named free grip and resolve both roles' waist-height meeting. */
function retainedMeeting(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
  handle: string,
  giver: IAutoMovieMotionHumanMeeting.IShareRole,
  receiver: IAutoMovieMotionHumanMeeting.IShareRole,
): IAutoMovieMotionHumanMeeting.IShared {
  if (!AutoMovieMotionHumanFrame.affords(context, { prop, sites: [handle], time: 0 }))
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "handle",
      value: handle,
      reason: `the offered prop ${prop} has no grip site named ${handle}`,
      fix: "name the offered prop and one of its free grip sites",
    });
  return AutoMovieMotionHumanMeeting.share(context, {
    kind: "handover",
    roles: [giver, receiver],
    prop,
  });
}

/** Stand or walk with the same occupied hand after the offer ends. */
const RETAINED_OFFER_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: "offerEnd", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
      {
        target: "walk",
        window: { start: "offerEnd", end: 1 },
        blend: "deliberate",
        keep: ["grip"],
      },
    ],
  });

/** Leave the receiving role when its hand is back. */
const EMPTY_HAND_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: { start: 1, end: 1 }, blend: "deliberate" },
      { target: "walk", window: { start: 1, end: 1 }, blend: "deliberate" },
    ],
  });

/** Withdraw an open offer early, or leave once the return starts. */
const HANDSHAKE_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: 0, end: "ready" },
        blend: "deliberate",
      },
      {
        target: "stand",
        window: { start: "relax", end: 1 },
        blend: "deliberate",
      },
      {
        target: "walk",
        window: { start: "relax", end: 1 },
        blend: "deliberate",
      },
    ],
  });
