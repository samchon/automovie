import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../authoring";
import { AutoMovieMotionHumanLadderTreeClimb } from "./AutoMovieMotionHumanLadderTreeClimb";

/** Action templates for a grippable ledge with reachable footholds on top. */
export namespace AutoMovieMotionHumanLedge {
  /** A pair of material frames, one for each side of the performer. */
  export interface ITargets {
    /** The left hand or foot's contact frame. */
    left: IAutoMovieMotionFrameTarget;

    /** The right hand or foot's contact frame. */
    right: IAutoMovieMotionFrameTarget;
  }

  /** A hold entered with both hands already on the ledge. */
  export interface IHang {
    /** Grip frames at the rim, with +Y out of the contact surface. */
    grips: ITargets;

    /** Positive hold duration in seconds. */
    hold: number;
  }

  /** One two-hand transfer along the same ledge. */
  export interface IShimmy {
    /** Grip frames already held on entry. */
    grips: ITargets;

    /** The next two grip frames along the ledge. */
    next: ITargets;

    /** The hand that moves first. */
    lead: AutoMovieHumanSide;

    /** Positive seconds on both grips before the first release. */
    shift: number;

    /** Positive seconds for the leading hand to reach the next grip. */
    leadReach: number;

    /** Positive seconds with both hands bearing before the other hand moves. */
    transfer: number;

    /** Positive seconds for the following hand to reach its next grip. */
    followReach: number;

    /** Positive seconds with both new grips closed before the action ends. */
    hold: number;
  }

  /** A ledge ascent with a crouched or standing finish. */
  export interface IAscent {
    /** The rim grips held from entry through the transfer onto the feet. */
    grips: ITargets;

    /** Sole frames on top of the ledge, with +Y up from the surface. */
    feet: ITargets;

    /** The first foot to plant on top. */
    lead: AutoMovieHumanSide;

    /** Positive seconds from the hang to the press over the rim. */
    pull: number;

    /** Positive seconds from the press to the first foot plant. */
    step: number;

    /** Positive seconds between the first and second foot plants. */
    follow: number;

    /** Positive seconds bearing on both feet before releasing the hands. */
    transfer: number;

    /** Positive seconds from hand release to the final posture. */
    settle: number;

    /** The shoulders and trunk over the rim before either foot plants. */
    pressPose: IAutoMovieMotionHumanExerciseKey.IKey;

    /** The posture at the first foot plant. */
    stepPose: IAutoMovieMotionHumanExerciseKey.IKey;

    /** The posture at the second foot plant, with both grips still closed. */
    transferPose: IAutoMovieMotionHumanExerciseKey.IKey;

    /** The finishing posture, crouched for mantle and upright for climb-up. */
    finishPose: IAutoMovieMotionHumanExerciseKey.IKey;
  }

  /**
   * Hold an existing two-handed ledge hang.
   *
   * Enter with the hands on the given grips and the legs clear. Both grips
   * bear throughout. `hanging` marks entry and opens cuts to a shimmy, mantle,
   * climb-up or drop-down using the same grips. The ending base is hanging.
   *
   * @param context The occurrence with the displayed hang and rim frames.
   * @returns The held hang for the requested seconds. Skill and seed keep its clock.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base` for an entry other
   *   than hanging. The phase clock refuses a nonpositive hold. The support
   *   fit refuses grips it cannot reach.
   * @mechanics delegated
   */
  export function hang(
    context: IAutoMovieMotionHumanActionContext<IHang>,
  ): IAutoMovieMotionHumanPrepared {
    AutoMovieMotionHumanEntry.base(context, ["hanging"]);
    const { grips, hold }: IHang = context.params;
    const phases: IAutoMovieMotionHumanPhases<"start" | "hanging" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "hanging", length: hold, fixed: true }],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.support(context, {
        phases,
        contacts: [
          { effector: GRIP.left, target: grips.left, kind: "grip" },
          { effector: GRIP.right, target: grips.right, kind: "grip" },
        ],
        balance: "free",
        ends: "hanging",
      }),
      parts: [],
      family: "ledgeHang",
      decisive: "hanging",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "ledgeShimmy", window: { start: "hanging", end: 1 } },
          { target: "mantle", window: { start: "hanging", end: 1 } },
          { target: "climbUp", window: { start: "hanging", end: 1 } },
          { target: "dropDown", window: { start: "hanging", end: 1 } },
        ],
      }),
    });
  }

  /**
   * Shimmy one grip pair along a ledge from an existing hang.
   *
   * The leading hand leaves at `leadRelease` and regrips at `leadGrip`.
   * The following hand stays on its old grip until `followRelease` and
   * regrips at `arrived`. The action ends hanging on the new pair.
   * From `arrived`, cut to a hang, shimmy, mantle, climb-up or drop-down.
   *
   * The staggered transfer uses the sequential hand movements studied by
   * Maselli et al. (2025, doi:10.1152/jn.00341.2024) as a contact-order reference.
   * The scene supplies the timing.
   *
   * @param context The occurrence with the entry hang and both grip pairs.
   * @returns The transfer with `arrived` decisive. Skill and seed keep the cues.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base` for an entry other
   *   than hanging. The phase clock refuses negative lengths or a clock with
   *   no duration. The support fit refuses unreachable grips or a transfer
   *   that leaves the body unsupported.
   * @mechanics delegated
   */
  export function shimmy(
    context: IAutoMovieMotionHumanActionContext<IShimmy>,
  ): IAutoMovieMotionHumanPrepared {
    AutoMovieMotionHumanEntry.base(context, ["hanging"]);
    const {
      grips,
      next,
      lead,
      shift,
      leadReach,
      transfer,
      followReach,
      hold,
    }: IShimmy = context.params;
    const follow: AutoMovieHumanSide = OTHER_SIDE[lead];
    const phases: IAutoMovieMotionHumanPhases<ShimmyInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "shift", length: shift, event: false, fixed: true },
          { name: "leadRelease", length: leadReach, fixed: true },
          { name: "leadGrip", length: transfer, fixed: true },
          { name: "followRelease", length: followReach, fixed: true },
          { name: "arrived", length: hold, fixed: true },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.support(context, {
        phases,
        contacts: [
          {
            effector: GRIP[lead],
            target: grips[lead],
            kind: "grip",
            end: "leadRelease",
          },
          {
            effector: GRIP[follow],
            target: grips[follow],
            kind: "grip",
            end: "followRelease",
          },
          {
            effector: GRIP[lead],
            target: next[lead],
            kind: "grip",
            start: "leadGrip",
          },
          {
            effector: GRIP[follow],
            target: next[follow],
            kind: "grip",
            start: "arrived",
          },
        ],
        balance: "free",
        ends: "hanging",
      }),
      parts: [],
      family: "ledgeShimmy",
      decisive: "arrived",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "ledgeHang", window: { start: "arrived", end: 1 } },
          { target: "ledgeShimmy", window: { start: "arrived", end: 1 } },
          { target: "mantle", window: { start: "arrived", end: 1 } },
          { target: "climbUp", window: { start: "arrived", end: 1 } },
          { target: "dropDown", window: { start: "arrived", end: 1 } },
        ],
      }),
    });
  }

  /**
   * Press over a grippable ledge and finish crouched on top.
   *
   * Enter hanging from the rim. At `pressed` the shoulders come over it.
   * Feet plant in order at `leadFootDown` and `bothFeetDown`. The hands
   * stay on their original grips until `handsFree`, after both feet bear.
   * Both feet stay planted through the crouched finish.
   *
   * Maldonado Toro (2017), fig. 2.8, shows the press and crouched top-out.
   * The scene supplies the phase lengths and posture keys.
   *
   * @param context The occurrence with the rim, top footholds and crouched finish.
   * @returns The mantle, decisive at `bothFeetDown`. Skill and seed keep the cues.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base` for an entry other
   *   than hanging. The phase clock refuses negative lengths or a clock with
   *   no duration. The support fit refuses unreachable contacts, unordered
   *   keys or an unsupported interval.
   * @mechanics delegated
   */
  export function mantle(
    context: IAutoMovieMotionHumanActionContext<IAscent>,
  ): IAutoMovieMotionHumanPrepared {
    return ascend(context, "mantle", "crouched");
  }

  /**
   * Climb from a two-handed ledge hang to standing on top.
   *
   * Use the same over-grip route and contact cues as {@link mantle}, with an
   * upright `finishPose`. After `handsFree` the body rises on both feet.
   * The ending base is standing.
   *
   * @param context The occurrence with the rim, top footholds and upright finish.
   * @returns The climb-up, decisive at `bothFeetDown`. Skill and seed keep the cues.
   * @throws {AutoMovieMotionHumanRefusal} The entry, phase and support refusals
   *   of {@link mantle}.
   * @mechanics delegated
   */
  export function climbUp(
    context: IAutoMovieMotionHumanActionContext<IAscent>,
  ): IAutoMovieMotionHumanPrepared {
    return ascend(context, "climbUp", "standing");
  }

  /**
   * Release both hands from a ledge and descend vertically to level ground.
   *
   * Enter hanging with the legs clear. Both grips carry until `release`.
   * The wire descent reserves the final 8% of `dropSeconds` for the held
   * two-foot landing. `land` starts that hold and `arrive` ends it. Hold zero
   * seconds to release on entry. The landing ends standing.
   *
   * @param context The existing ledge hang, authored seconds and landing height.
   * @returns The descent row of {@link AutoMovieMotionHumanLadderTreeClimb.dropFromBranch}.
   * @throws {AutoMovieMotionHumanRefusal} As the branch drop refuses an
   *   incompatible entry, invalid seconds or a non-descending or off-floor route.
   * @see https://github.com/mrdoob/three.js/blob/55ac1a2b1c21705e768cac2d0542f48d7e69bd32/src/extras/core/Curve.js#L199-L240
   * @mechanics delegated
   */
  export function dropDown(
    context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLadderTreeClimb.IBranchDrop>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanLadderTreeClimb.dropFromBranch(context);
  }
}

/** Author the support transfer shared by both ledge finishes. */
function ascend(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLedge.IAscent>,
  family: "mantle" | "climbUp",
  ends: "crouched" | "standing",
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["hanging"]);
  const {
    grips,
    feet,
    lead,
    pull,
    step,
    follow,
    transfer,
    settle,
    pressPose,
    stepPose,
    transferPose,
    finishPose,
  }: AutoMovieMotionHumanLedge.IAscent = context.params;
  const trailing: AutoMovieHumanSide = OTHER_SIDE[lead];
  const phases: IAutoMovieMotionHumanPhases<AscentInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "pull", length: pull, event: false, fixed: true },
        { name: "pressed", length: step, fixed: true },
        { name: "leadFootDown", length: follow, fixed: true },
        { name: "bothFeetDown", length: transfer, fixed: true },
        { name: "handsFree", length: settle, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.support(context, {
      phases,
      contacts: [
        {
          effector: GRIP.left,
          target: grips.left,
          kind: "grip",
          end: "handsFree",
        },
        {
          effector: GRIP.right,
          target: grips.right,
          kind: "grip",
          end: "handsFree",
        },
        {
          effector: { type: "foot", side: lead },
          target: feet[lead],
          start: "leadFootDown",
        },
        {
          effector: { type: "foot", side: trailing },
          target: feet[trailing],
          start: "bothFeetDown",
        },
      ],
      keys: [
        { time: "pressed", posture: pressPose },
        { time: "leadFootDown", posture: stepPose },
        { time: "bothFeetDown", posture: transferPose },
        { time: "handsFree", posture: transferPose },
        { time: "end", posture: finishPose, stop: true },
      ],
      balance: "free",
      ends,
    }),
    parts: [],
    family,
    decisive: "bothFeetDown",
  });
}

type ShimmyInstant =
  | "start"
  | "shift"
  | "leadRelease"
  | "leadGrip"
  | "followRelease"
  | "arrived"
  | "end";

type AscentInstant =
  | "start"
  | "pull"
  | "pressed"
  | "leadFootDown"
  | "bothFeetDown"
  | "handsFree"
  | "end";

const OTHER_SIDE: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanSide>> = {
  left: "right",
  right: "left",
};
const GRIP: Readonly<
  Record<AutoMovieHumanSide, IAutoMovieMotionHumanBase.ISupportEffector>
> = {
  left: { type: "hand", side: "left", surface: "grip" },
  right: { type: "hand", side: "right", surface: "grip" },
};
