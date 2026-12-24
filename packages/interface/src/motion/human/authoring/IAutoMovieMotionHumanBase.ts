import type { IAutoMovieMotionEvent } from "../../schedule/IAutoMovieMotionEvent";
import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieMotionPerformance } from "../../IAutoMovieMotionPerformance";
import type { IAutoMovieMotionHumanEnteredRoute } from "../../command/IAutoMovieMotionHumanEnteredRoute";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type {
  IAutoMovieMotionFrameTargetOffset,
} from "../../frame/IAutoMovieMotionFrameTargetOffset";
import type {
  IAutoMovieMotionFrameTargetProportional,
} from "../../frame/IAutoMovieMotionFrameTargetProportional";
import type {
  IAutoMovieMotionFrameTargetRoot,
} from "../../frame/IAutoMovieMotionFrameTargetRoot";
import type {
  IAutoMovieMotionFrameTargetSite,
} from "../../frame/IAutoMovieMotionFrameTargetSite";
import type {
  IAutoMovieMotionFrameTargetSurface,
} from "../../frame/IAutoMovieMotionFrameTargetSurface";
import type { IAutoMovieMotionManner } from "../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionTarget } from "../../target/IAutoMovieMotionTarget";
import type { IAutoMovieMotionHumanActionLaw } from "../action/IAutoMovieMotionHumanActionLaw";
import type { IAutoMovieMotionHumanTrunk } from "../body/IAutoMovieMotionHumanTrunk";
import type { IAutoMovieMotionHumanContactTravel } from "../contact/IAutoMovieMotionHumanContactTravel";
import type { IAutoMovieMotionHumanGait } from "../locomotion/IAutoMovieMotionHumanGait";
import type { IAutoMovieMotionHumanPace } from "../locomotion/IAutoMovieMotionHumanPace";
import type { IAutoMovieMotionHumanPreparedPart } from "../performance/IAutoMovieMotionHumanPreparedPart";
import type { IAutoMovieMotionHumanPreparedPosture } from "../performance/IAutoMovieMotionHumanPreparedPosture";
import type { IAutoMovieMotionHumanPose } from "../posture/IAutoMovieMotionHumanPose";
import type { IAutoMovieMotionHumanPosture } from "../posture/IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanSupport } from "../support/IAutoMovieMotionHumanSupport";
import type { IAutoMovieMotionHumanExerciseKey } from "../templates/activity/IAutoMovieMotionHumanExerciseKey";
import type { IAutoMovieMotionHumanSwim } from "../templates/activity/IAutoMovieMotionHumanSwim";
import type { IAutoMovieMotionHumanBikeTransfer } from "../templates/carrier/IAutoMovieMotionHumanBikeTransfer";
import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";
import type {
  IAutoMovieMotionHumanEffectorFoot,
} from "../templates/interaction/IAutoMovieMotionHumanEffectorFoot";
import type {
  IAutoMovieMotionHumanEffectorHand,
} from "../templates/interaction/IAutoMovieMotionHumanEffectorHand";
import type {
  IAutoMovieMotionHumanEffectorKnee,
} from "../templates/interaction/IAutoMovieMotionHumanEffectorKnee";
import type {
  IAutoMovieMotionHumanEffectorPelvis,
} from "../templates/interaction/IAutoMovieMotionHumanEffectorPelvis";
import type { IAutoMovieMotionHumanEntryState } from "../templates/interaction/IAutoMovieMotionHumanEntryState";
import type { IAutoMovieMotionHumanFitGoals } from "../templates/interaction/IAutoMovieMotionHumanFitGoals";
import type { IAutoMovieMotionHumanFormation } from "../templates/interaction/IAutoMovieMotionHumanFormation";
import type { IAutoMovieMotionHumanGetUp } from "../templates/interaction/IAutoMovieMotionHumanGetUp";
import type { IAutoMovieMotionHumanLieDown } from "../templates/interaction/IAutoMovieMotionHumanLieDown";
import type { IAutoMovieMotionHumanRopeTraverseRope } from "../templates/interaction/IAutoMovieMotionHumanRopeTraverseRope";
import type { IAutoMovieMotionHumanCrabWalk } from "../templates/locomotion/IAutoMovieMotionHumanCrabWalk";
import type { IAutoMovieMotionHumanSeated } from "../templates/locomotion/IAutoMovieMotionHumanSeated";
import type { IAutoMovieMotionHumanTravelAvoidance } from "../templates/locomotion/IAutoMovieMotionHumanTravelAvoidance";
import type { IAutoMovieMotionHumanWalkableFloor } from "../templates/locomotion/IAutoMovieMotionHumanWalkableFloor";
import type { IAutoMovieMotionHumanWalkCadence } from "../templates/locomotion/IAutoMovieMotionHumanWalkCadence";
import type { IAutoMovieMotionHumanWalkFacing } from "../templates/locomotion/IAutoMovieMotionHumanWalkFacing";
import type {
  IAutoMovieMotionHumanWalkFacingYaw,
} from "../templates/locomotion/IAutoMovieMotionHumanWalkFacingYaw";
import type { IAutoMovieMotionHumanWalkGait } from "../templates/locomotion/IAutoMovieMotionHumanWalkGait";
import type { IAutoMovieMotionHumanWalkParams } from "../templates/locomotion/IAutoMovieMotionHumanWalkParams";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanBaseBounce } from "./IAutoMovieMotionHumanBaseBounce";
import type { IAutoMovieMotionHumanQuantity } from "./IAutoMovieMotionHumanQuantity";
import type { IAutoMovieMotionHumanBaseClimbBranches } from "./IAutoMovieMotionHumanBaseClimbBranches";
import type { IAutoMovieMotionHumanBaseClimbHands } from "./IAutoMovieMotionHumanBaseClimbHands";
import type { IAutoMovieMotionHumanBaseClimbLadder } from "./IAutoMovieMotionHumanBaseClimbLadder";
import type { IAutoMovieMotionHumanBaseClimbLine } from "./IAutoMovieMotionHumanBaseClimbLine";
import type { IAutoMovieMotionHumanBaseClimbRope } from "./IAutoMovieMotionHumanBaseClimbRope";
import type { IAutoMovieMotionHumanBaseGlideBody } from "./IAutoMovieMotionHumanBaseGlideBody";
import type { IAutoMovieMotionHumanBaseGlideDeck } from "./IAutoMovieMotionHumanBaseGlideDeck";
import type { IAutoMovieMotionHumanBaseGlideEdge } from "./IAutoMovieMotionHumanBaseGlideEdge";
import type { IAutoMovieMotionHumanBaseGlideRunner } from "./IAutoMovieMotionHumanBaseGlideRunner";
import type {
  IAutoMovieMotionHumanBasePlain,
} from "./IAutoMovieMotionHumanBasePlain";
import type {
  IAutoMovieMotionHumanBaseSeated,
} from "./IAutoMovieMotionHumanBaseSeated";
import type { IAutoMovieMotionHumanBaseSupportRegion } from "./IAutoMovieMotionHumanBaseSupportRegion";
import type { IAutoMovieMotionHumanBaseSupportSeat } from "./IAutoMovieMotionHumanBaseSupportSeat";
import type { IAutoMovieMotionHumanTravelLoad } from "./IAutoMovieMotionHumanTravelLoad";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * What carries a body: the base axis of the grammar. A person stands, sits,
 * kneels, crouches, lies, leans or hangs. Every act that leaves the root and
 * the legs alone is performed on the base it is entered on.
 *
 * An action that changes the base, such as sitting down or lying down,
 * declares the base it ends on (`IAutoMovieMotionHumanPrepared.ends`). The
 * performance passes it on as the next action's entry, through every action
 * that declares none. So a drink taken seated, and the rise after it, read the
 * seat that was sat on.
 *
 * A seat that moves, such as a saddle, is a seated base whose support is the
 * moving prop. The seat record is where the seat was when it was sat on.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export type IAutoMovieMotionHumanBase =
  | IAutoMovieMotionHumanBaseSeated
  | IAutoMovieMotionHumanBasePlain;

/**
 * The base kinds as data, the props of the base commands
 * (`AutoMovieMotionHumanBase`), and how a base is passed from one action to the
 * next.
 */
export namespace IAutoMovieMotionHumanBase {
  /**
   * What `AutoMovieMotionHumanBase.entered`, `stand`, `seat`, `kneel` and `lie`
   * take: only the act's phases, since the entry decides the rest.
   *
   * @template Instant The instants the phases name.
   */
  export interface IProps<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases; the base lasts their duration. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
  }

  /**
   * Entry channels and bearings left for another part of the action. A hand
   * that holds a prop at the entry, its arm, its digits and its bearing are
   * always left to the prop's custody.
   */
  export interface IEntered extends IProps<string>, IEntry {}

  /** What an entered base keeps and what it must be. */
  export interface IEntry {
    /** Release this arm's entry bearings while retaining grips and strikes. */
    releaseArm?: AutoMovieHumanSide;

    /** What the entry must be; anything when absent. */
    require?: IEntryRequirement;
  }

  /** What a body must enter an action with. Every field given must hold. */
  export interface IEntryRequirement {
    /**
     * The base kind, or the kinds of which any one admits the entry; any base
     * when absent.
     */
    base?: Kind | readonly Kind[];

    /** Every entered support must rest through the phases; it may move when absent. */
    stationary?: true;

    /** The feet that must bear; neither has to when absent. */
    planted?: readonly AutoMovieHumanSide[];

    /**
     * Each part must already bear in the stated way on entry. A lying base
     * alone cannot establish that the back is supported. Omit for no such
     * requirement.
     */
    bearing?: readonly Pick<IAutoMovieMotionHumanEntryState.ISupport, "part" | "kind">[];

    /** The hands that must hold nothing and bear nothing; none when absent. */
    free?: readonly AutoMovieHumanSide[];

    /** The props the hands must hold; none when absent. */
    held?: readonly IEntryHeld[];

    /**
     * Require the textile's hoist to be attached to the named staff on
     * entry. Refuse when the attachment cannot be established. A grip on
     * the staff is a separate requirement under `held`. Omit to skip this check.
     */
    hoist?: IEntryHoist;

    /** Other performers the action requires to act with; none when absent. */
    partner?: readonly IEntryPartner[];
  }

  /** A prop a performer must enter an action holding. */
  export interface IEntryHeld {
    /** The prop's subject. */
    prop: string;

    /** The hand that holds it; either one when absent. */
    side?: AutoMovieHumanSide;

    /**
     * Require this parry to have met the held blade at the preceding
     * strike's stop. Its wielded target must identify that strike, which
     * must permit the take. The wielder keeps the same grip into this
     * action. Refuse an ambiguous match or an unverified meeting.
     */
    takenBy?: IAutoMovieMotionPerformance.IActionKey;
  }

  /** Two distinct prop subjects joined along the textile's hoist. */
  export interface IEntryHoist {
    /** The textile whose edge is attached. */
    textile: string;

    /** The staff carrying that edge. */
    staff: string;
  }

  /** Another performer an action requires at entry. */
  export interface IEntryPartner {
    /** The partner's subject; none is named when absent. */
    partner: string | undefined;
  }

  /** A kneeling transition's clock, base, and optional cues for composition. */
  export interface IPreparedKneelTransition {
    /** The transition's clock. */
    phases: IAutoMovieMotionHumanPhases<string>;

    /** The base part that carries the transition. */
    base: IAutoMovieMotionHumanPreparedPart;

    /** The event at the decisive instant; none when absent. */
    decisive?: string;

    /** The channels an overlay may take during the transition. */
    yields?: IAutoMovieMotionHumanActionLaw["yields"];
  }

  /** Continue a hooked traverse from four fixed contacts at the previous action's end. */
  export interface IHookedTraverseContinuation extends IAutoMovieMotionHumanRopeTraverseRope {
    /** Both feet hook over the same bar that bears both hand grips. */
    style: "monkey";

    /** Enter on the preceding action's displayed hanging support. */
    entry: "hanging";

    /** Signed metres from the entered leading hand along the bar's +X axis. */
    along: number;
  }

  /** A rope course's clock and fitted base for a composed action. */
  export interface IPreparedRopeTraverse {
    /** Course-local timing, including the mount and transfer events it takes. */
    phases: IAutoMovieMotionHumanPhases<string>;

    /** Whole-body tracks, material contact windows and the defaults used. */
    base: IAutoMovieMotionHumanPreparedPart;
  }

  /**
   * What `AutoMovieMotionHumanBase.stand` takes: the act's phases and the quiet
   * stance's sway, side and support.
   *
   * @template Instant The instants the phases name.
   */
  export interface IStand<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /**
     * The postural sway's RMS, metres, 0 or more; 0 stands still. When absent,
     * the elite sway (3 mm, Prieto et al. 1996) scaled up for a less skilled
     * performer (4.8 mm for a novice, Perrin et al. 2002).
     */
    sway?: number;

    /**
     * The side whose frame the side-to-side sway is signed in, so a left act's
     * sway mirrors a right one's; the right when absent.
     */
    side?: AutoMovieHumanSide;

    /**
     * The prop stood on (a cart's bed, a deck), whose motion carries the
     * stance. When absent, the prop both entry feet stand on, if any.
     */
    on?: string;

    /** Named support plane under both soles at spawn on the moving prop. */
    deck?: string;
  }

  /**
   * A base carried by a moving site (`AutoMovieMotionHumanBase.ride`): a rider
   * on a saddle, a driver on a seat, a passenger on a deck or a tread.
   *
   * @template Instant The instants the phases name.
   */
  export interface IRide<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /**
     * The carrying site, on any entity. A seated body entered on a carrier may
     * name the carrier's `root` instead and keeps its entered place there.
     */
    site: IAutoMovieMotionFrameTargetSite | IAutoMovieMotionFrameTargetRoot;

    /**
     * How the body rests on the site, the supports its contact windows record:
     *
     * - `seat`: the seat bones and any ground plants of the seated entry;
     * - `astride`: the seat bones and both thighs on the carrier's flanks,
     *   with the displayed entry soles held at `feet` when provided;
     * - `stand`: both feet on `site`, or each on its own site with `feet`;
     * - `hang`: none of its own, held by the act's grips.
     *
     * A `seat` rider's soles rest at `feet` when provided.
     */
    posture: "seat" | "astride" | "stand" | "hang";

      /** A transfer between the floor and a stopped seat. Absent during continuous riding. */
      transfer?: {
        /** Direction of the support change. */
        mode: "mount" | "dismount";
        /** Boundary line in world metres with heading in degrees about +Y. */
        line: IAutoMovieMotionHumanBikeTransfer.ILine;
        /** Last foot on the floor when mounting, first when dismounting. */
        pivot: AutoMovieHumanSide;
        /** Instant the first foot arrives and the second leaves. */
        switchAt: Instant;
        /**
         * Sole clearance above the higher endpoint in metres.
         * @exclusiveMinimum 0
         */
        lift: number;
        /** Grounded destination in world metres and heading degrees for dismount only. */
        stance?: IAutoMovieMotionHumanBikeTransfer.ILine;
      };

    /**
     * The share of the inverted-pendulum balance angle `atan(a_h / g)` the
     * trunk leans by against the site's horizontal acceleration, in [0, 1]: 0
     * rides rigidly, 1 leans fully. The `ride.leanShare` default when absent.
     * @minimum 0
     * @maximum 1
     */
    share?: number;

    /**
     * The share of the carrier's own pitch and roll since the action's start
     * that the body leans against, in [0, 1]. It keeps a rider upright while
     * the horse rears or the deck rolls. None when absent.
     * @minimum 0
     * @maximum 1
     */
    attitude?: number;

    /**
     * Whether the site is averaged over one period of the carrier's `stride`
     * cycle, centred on each second. The body then rides the carrier's mean
     * path while the back rises and falls under it, as a jockey's crouch does
     * (Pfau et al. 2009, Science 325:289). The site as it moves when absent. A
     * carrier with no `stride` cycle is refused as a `participant`: leave this
     * out.
     */
    average?: boolean;

    /**
     * With `stand`, each foot on its own moving site and the root carried at
     * their midpoint. Without these sites, both feet use `site`.
     * With `seat`, the rests of the soles, which may move apart from the seat,
     * such as pedals.
     * With `astride`, two peg sites fixed to the same prop as the seat.
     * The soles must already meet the peg positions and surface normals at
     * entry. The seat and pegs carry the entry pose rigidly: share and
     * attitude default to zero and averaging must be off.
     */
    feet?: IAutoMovieMotionHumanBase.IFeet;
  }

  /** Two moving foot sites. */
  export interface IFeet {
    /** The left foot's site. */
    left: IAutoMovieMotionFrameTargetSite;

    /** The right foot's site. */
    right: IAutoMovieMotionFrameTargetSite;
  }

  /**
   * A body hung on hand and foot holds over an act
   * (`AutoMovieMotionHumanBase.hang`): a ladder, a rope, a tree, a climbing
   * wall, monkey bars. Hand-over-hand travel along a rope or bars is a hang
   * whose stances move one hand at a time.
   *
   * The stances follow one another on the act's phases. Each is reached at its
   * instant, and its holds bear from then until the next stance's instant; the
   * last stance holds until the phases' end. A hold kept from one stance to the
   * next stays where it bore. A hold that moves lets go only once the next
   * stance's new holds bear, unless the stance lets it go free.
   *
   * @template Instant The instants the phases name.
   */
  export interface IHang<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /**
     * The stances in order, at least one; each instant later than the one
     * before.
     *
     * @minItems 1
     */
    stances: readonly IAutoMovieMotionHumanBase.IHangStance<Instant>[];

    /**
     * Whether the holds belong to one rigid frame the hands brace on, such as a
     * ladder, monkey bars or a climbing wall. Each stance then keeps the body's
     * roll square to it and the pelvis centred over the holds. A rope or a
     * branch leaves the roll free. `false` when absent.
     */
    braced?: boolean;
  }

  /**
   * One stance of a hang: the holds the body bears on at once.
   *
   * @template Instant The instants the phases name.
   */
  export interface IHangStance<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /**
     * The instant the stance is reached. The move into it opens at the instant
     * of the stance before, or at the action's start for the first.
     */
    time: Instant;

    /**
     * The holds, at least one.
     *
     * @minItems 1
     */
    holds: readonly IAutoMovieMotionHumanBase.IHold[];

    /**
     * The limbs that let go of their holds in this stance and hang free,
     * bearing on nothing; none when absent.
     */
    free?: readonly IAutoMovieMotionHumanBase.IHoldEffector[];

    /**
     * The posture the stance stays nearest: the whole body's tilt in degrees
     * and the joints it names in clinical degrees. A hanging tuck draws the
     * hips and knees up clear of the floor below a rope. The entry's posture
     * when absent.
     */
    prefer?: IAutoMovieMotionHumanLieDown.IPose;

    /**
     * The heading the stance faces, degrees about +Y from the entry heading,
     * positive toward the performer's left. A quarter turn lies the body along
     * a rope that ran across it. The entry's heading when absent.
     */
    turn?: number;
  }

  /** One hold of a stance: a hand, a foot or a knee bearing on a site. */
  export interface IHold {
    /** The body point that holds. */
    effector: IAutoMovieMotionHumanBase.IHoldEffector;

    /**
     * Where it bears: a site such as a rung, a rail, a branch or a rope's grip
     * point; a frame offset from a site, so two hands take one rung a
     * shoulder's width apart; or the floor under a point. The frame's origin is
     * the contact point and its +Y the outward normal.
     */
    target: IAutoMovieMotionHumanBase.IHoldTarget;

    /**
     * `grip`, a hand closed on a handle, holding as well as pressing; `bear`,
     * pressed by the body's weight. `grip` for a hand and `bear` for a foot or
     * a knee when absent.
     */
    kind?: "grip" | "bear";

    /**
     * Whether the effector is set down anew in this stance, even on the site it
     * bore on before (a regrip); it stays where it bore when absent.
     */
    step?: boolean;

    /**
     * The static friction coefficient between the effector and the surface,
     * positive, for a hold that bears without gripping (a sole on a wall).
     * While the hold carries the body alone, the line from the effector to the
     * hips may lean off the hold's normal by at most `atan(friction)`. The hang
     * refuses a stance beyond it: add a grip or bring the hips over the hold.
     * Unchecked when absent.
     * @exclusiveMinimum 0
     */
    friction?: number;
  }

  /**
   * Where a hang's hold bears, as a frame whose origin is the contact point and
   * whose +Y is the normal the effector presses against:
   *
   * - a site on an entity, or a frame offset from one;
   * - the support surface under a point, such as the floor before a first rung;
   * - a frame offset from that surface point, such as a starting block's plate.
   *
   * A surface hold and its offset are read once, at the act's start.
   */
  export type IHoldTarget =
    | IAutoMovieMotionFrameTargetSite
    | IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite>
    | IAutoMovieMotionFrameTargetSurface
    | IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSurface>;

  /**
   * A body point that can hold in a hang: a hand, a foot, a knee, or the pelvis
   * bearing on a seat (a body moved from one seat to another through its feet,
   * as a stand-pivot transfer moves it).
   */
  export type IHoldEffector =
    | IAutoMovieMotionHumanEffectorHand
    | IAutoMovieMotionHumanEffectorFoot
    | IAutoMovieMotionHumanEffectorKnee
    | IAutoMovieMotionHumanEffectorPelvis;

  /** One base kind. */
  export type Kind =
    | "standing"
    | "seated"
    | "kneeling"
    | "crouched"
    | "lying"
    | "leaning"
    | "hanging"
    | "airborne"
    | "immersed";

  /**
   * The base a body is on as it leaves an action at a share of it: the
   * action's declared base, the base it was entered on, the supports open at
   * the instant and the share of the action reached.
   */
  export interface IAfterProps {
    /**
     * Action's declared ending base; undefined leaves support-derived
     * classification in charge.
     */
    declared: IAutoMovieMotionHumanBase | undefined;
    /**
     * Base held on entry, available when the current supports do not determine
     * a replacement.
     */
    entered: IAutoMovieMotionHumanBase;
    /** Borrowed supports open at the sampled instant. */
    supports: readonly IAutoMovieMotionHumanEntryState.ISupport[];
    /**
     * Action progress; the declared final base takes precedence at share >= 1 -
     * 1e-9.
     */
    ratio: number;
  }

  /**
   * A route a body walks or runs in whole steps
   * (`AutoMovieMotionHumanBase.route`).
   */
  export interface IRoute {
    /**
     * Where the body arrives: a frame on the floor whose heading is the facing
     * on arrival, or a person, prop or point to walk up to. Read once, at the
     * travel's opening second.
     */
    target: IAutoMovieMotionFrameTarget | IAutoMovieMotionTarget;

    /**
     * The heading on arrival: the last steps' (`path`), the entry heading
     * (`entry`), or a heading in degrees about world +Y, 0 toward +Z. The
     * target frame's heading when absent.
     */
    arrivalFacing?: "path" | "entry" | IAutoMovieMotionHumanWalkFacingYaw;

    /**
     * How far short of the target the body stops, facing it. The feet arrive on
     * the target when absent.
     */
    gap?: IGap;

    /**
     * Whether a moving target is followed: `true` walks to where it comes to
     * rest, and `"pace"` also keeps its speed on the way. The target is read once,
     * at the travel's opening second, when absent.
     */
    track?: IAutoMovieMotionHumanGait.ApproachTrack;

    /**
     * Seconds the body lags behind a target it paces, its reaction time, 0 or
     * more. It follows without delay when absent.
     *
     * @minimum 0
     */
    delay?: number | IAutoMovieMotionHumanQuantity;

    /**
     * The arm swing as a multiple of the pace's own: 0 holds the arms still, as
     * for hands on a handle. 1 when absent.
     *
     * @minimum 0
     * @maximum 2
     */
    armSwing?: number;

    /** The load held on the way, which can slow the pace; none when absent. */
    load?: IAutoMovieMotionHumanTravelLoad;

    /** The people and floor obstacles passed around; none when absent. */
    avoid?: IAutoMovieMotionHumanTravelAvoidance;

    /**
     * The walkable floor the route keeps to. The way around its gaps is chosen
     * when the travel opens. The level floor without gaps when absent.
     */
    within?: IAutoMovieMotionHumanWalkableFloor;

    /**
     * Frames passed on the way, in order; only their positions are read. None
     * when absent.
     */
    via?: readonly IAutoMovieMotionFrameTarget[];

    /**
     * A gap the body passes through between two standing surfaces, such as two
     * walls or two seated people. The compiler measures the body's width against
     * the gap's and chooses how far the trunk turns and where the arms go. A gap
     * too narrow for the turned body is refused with the missing width. The way
     * is open when absent.
     */
    between?: IGapPassage;

    /** Explicit walking steps and closing contact on one regular clock. */
    steps?: IAutoMovieMotionHumanWalkParams.ISteps;

    /**
     * The speed; one with a `duty` below half runs. The body's own preferred
     * walk, where a metre costs it least, when both pace and steps are absent.
     */
    pace?: IAutoMovieMotionHumanPace;

    /**
     * Where the chest faces while walking: along the `path`, the entry heading
     * (`entry`), toward a frame, at a fixed heading, or turned from a floor
     * point. It stays on a frame that moves. A heading is `type: "yaw"` in
     * degrees about world +Y, 0 toward +Z. `path` when absent; a run faces
     * along its path. `arrivalFacing` sets how the gait ends.
     */
    facing?:
      | "path"
      | "entry"
      | IAutoMovieMotionFrameTarget
      | IAutoMovieMotionHumanWalkFacing.IFacing;

    /**
     * The performer's manner of stepping: pace, tempo and effort. The gait's own
     * when absent.
     */
    manner?: IAutoMovieMotionManner;

    /**
     * A styled gait of the route's own, field by field over the pace's gait.
     * Over a walk: a march's drill step, a sneak's lowered pelvis, a limp. Over
     * a run: a drill's double time. The pace's gait alone when absent. `stride`
     * scales the steps.
     */
    gait?: Omit<Partial<IAutoMovieMotionHumanWalkGait>, "step">;

    /**
     * A place in a moving formation to keep: the body arrives when its station
     * does, and its steps fit the station's span. Free of any formation when
     * absent.
     */
    station?: IAutoMovieMotionHumanFormation.IStation;

    /**
     * A beat to step to: the step period follows the beat track's, a march in
     * time with a drum. The gait's own cadence when absent.
     */
    cadence?: IAutoMovieMotionHumanWalkCadence.ICadence;

    /**
     * The moving prop the route is walked on, such as a wagon's bed or a deck.
     * The route is planned on the prop as it stood at the start and carried by
     * it, each foot planted on the prop. The fixed floor when absent.
     */
    on?: IAutoMovieMotionHumanWalkParams.IOn;

    /**
     * Additional shoulder abduction as the arms swing, in [0, 30] degrees. Zero
     * when absent.
     * @minimum 0
     * @maximum 30
     */
    elbows?: number;

    /**
     * The step length as a multiple of the pace's own, in [0.6, 1.3]: a
     * stroll's long easy steps or a trudge's short ones. 1 when absent.
     * @minimum 0.6
     * @maximum 1.3
     */
    stride?: number;
  }

  /** The floor distance a route leaves between the chest and its target. */
  export interface IGap {
    /**
     * Horizontal metres from the front of the chest, or an explicit measured
     * arm-reach law.
     */
    distance: number | IArmReach;

    /**
     * Where around a person to stop, in that person's own frame; along the line
     * from the start when absent.
     */
    from?: IAutoMovieMotionHumanGait.ApproachSide;
  }

  /** Two surfaces that face each other with the route running between them. */
  export interface IGapPassage {
    /**
     * A point on the first surface. Its +Y leaves the surface toward the other
     * one.
     */
    first: IAutoMovieMotionFrameTarget;

    /** A point on the second surface, its +Y toward the first. */
    second: IAutoMovieMotionFrameTarget;

    /**
     * The shoulder that goes through first. The one that needs the smaller turn
     * when absent.
     */
    lead?: AutoMovieHumanSide;
  }

  /** Twice the horizontal reach of the performer's arm, for a symmetric meeting. */
  export interface IArmReach {
    readonly type: "armReach";
    /**
     * Elbow flexion in degrees from full extension.
     * @minimum 0
     * @maximum 180
     */
    readonly elbow: number;
    /**
     * Vertical shoulder-to-wrist drop divided by the straight arm length.
     * @minimum 0
     * @maximum 1
     */
    readonly dropShare: number;
  }

  /**
   * A floor frame a travel stands on at an instant of its act (`ITravel.pass`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IPass<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The frame stood on: its floor point and heading. */
    target: IAutoMovieMotionFrameTarget;

    /**
     * The instant the body stands on it and walks on from; the first leg ends
     * at or before it, and the second fits between it and `to`.
     */
    time: Instant;
  }

  /**
   * A route travelled between two instants of an act's phases
   * (`AutoMovieMotionHumanBase.travel`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ITravel<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IRoute {
    /** The act's phases; the base lasts as long as they do. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The instant the first step starts. */
    start: Instant;

    /**
     * The instant by which the body has arrived; at or after the route's
     * seconds past `from`.
     */
    end: Instant;

    /**
     * A frame the body stands on at an instant, as a helper keeps beside a
     * person. The walk reaches it by `pass.at` and holds still on it until
     * then. It then walks on to `target`; `route` with `pass` measures each
     * leg. One leg when absent.
     */
    pass?: IPass<Instant>;
  }

  /**
   * A floor posture a lie down passes through or ends in: one of the lying and
   * sitting positions, or a posture on the way (`sit` on the floor with the
   * knees up, `kneel`, `quadruped` on hands and knees).
   */
  export type FloorPosture =
    | IAutoMovieMotionHumanLieDown.Position
    | "sit"
    | "kneel"
    | "quadruped";

  /**
   * One stage of a lie down: the floor posture the body arrives in at an
   * instant.
   *
   * @template Instant The instants the phases name.
   */
  export type IFloorStage<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > =
    | IFloorKneelStage<Instant>
    | IFloorSideSitStage<Instant>
    | IFloorPlainStage<Instant>;

  /**
   * A stage that ends on both knees.
   *
   * @template Instant The instants the phases name.
   */
  export interface IFloorKneelStage<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IFloorStageArrival<Instant> {
    /** The floor posture. */
    posture: "kneel";

    /**
     * The knee that lands first; the other lands by the stage's instant. Both
     * land together when absent.
     */
    lead?: AutoMovieHumanSide;
  }

  /**
   * A stage that ends sitting on one hip.
   *
   * @template Instant The instants the phases name.
   */
  export interface IFloorSideSitStage<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IFloorStageArrival<Instant> {
    /** The floor posture. */
    posture: "sitSide";

    /**
     * The side both feet are folded to; the body leans on the other hip. They
     * are folded to the left when absent.
     */
    legs?: AutoMovieHumanSide;
  }

  /**
   * A stage that ends in any other floor posture.
   *
   * @template Instant The instants the phases name.
   */
  export interface IFloorPlainStage<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IFloorStageArrival<Instant> {
    /** The floor posture. */
    posture: Exclude<FloorPosture, "kneel" | "sitSide">;
  }

  /**
   * How a body arrives in a floor posture.
   *
   * @template Instant The instants the phases name.
   */
  export interface IFloorStageArrival<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The instant the body arrives in it. */
    time: Instant;

    /**
     * The regions that touch the floor on the way to this posture and may bear
     * weight there, such as the left palm and the left hip of a side sit. The
     * engine finds when and where each lands. Only the regions the posture
     * itself rests on touch the floor when absent.
     */
    touches?: readonly AutoMovieHumanoidRegion[];

    /**
     * `static` keeps the centre of mass over the supports while the body goes
     * down to this posture. `free` lets it fall there. `static` when absent.
     */
    balance?: "static" | "free";
  }

  /**
   * A lie down onto the floor, from standing, kneeling or crouched over the
   * hands (`AutoMovieMotionHumanBase.lieDown`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ILieDown<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases; the base lasts as long as they do. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The instant the body starts down from its entry. */
    start: Instant;

    /**
     * The floor postures in order, at least one, at rising instants after
     * `start`; the last is the position the body lies or sits in, held to the
     * act's end.
     *
     * @minItems 1
     */
    route: readonly IFloorStage<Instant>[];

    /** The surface it goes down on. The floor under the body when absent. */
    on?: IAutoMovieMotionFrameTarget;
  }

  /**
   * A stance a rise from the floor passes through
   * (`IAutoMovieMotionHumanGetUp.Stage`), or `palmsDown`. In `palmsDown` the
   * body lies face down, both palms beside the chest, taking the upper body's
   * weight before the trunk leaves the floor.
   */
  export type RiseStage = IAutoMovieMotionHumanGetUp.Stage | "palmsDown";

  /** The entered floor stance. `seated` has a seat contact on the floor. */
  export type RiseEntry = "supine" | "prone" | "low" | "seated";

  /**
   * One stage of a rise: the stance the body arrives in at an instant.
   *
   * @template Instant The instants the phases name.
   */
  export interface IRiseStage<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The stance. */
    stage: RiseStage;

    /** The instant the body arrives in it. */
    time: Instant;
  }

  /**
   * A rise from the floor to standing, from lying, kneeling or crouched
   * (`AutoMovieMotionHumanBase.getUp`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IGetUp<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases; the base lasts as long as they do. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The instant the body starts up from its entry. */
    start: Instant;

    /**
     * The stances in order, at least one, at rising instants after `from`; the
     * last is `stood`, reached at the act's end.
     *
     * @minItems 1
     */
    route: readonly IRiseStage<Instant>[];

    /** The foot that steps ahead into a half kneel. */
    lead: AutoMovieHumanSide;
  }

  /**
   * A transition between sitting on a raised surface's long edge (a bed, a
   * sofa, a bench) and lying on it (`AutoMovieMotionHumanBase.lieOn`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ILieOn<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases; the base lasts as long as they do. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The subject of the prop lain on. */
    prop: string;

    /** The prop's lying surface affordance; `surface` when absent. */
    surface?: string;

    /** The prop's seat affordance on the long edge the body sits on. */
    edge: string;

    /** The lying position: on the back or on the side; on the back when absent. */
    position?: "supine" | "lateral";

    /**
     * Whether the body rises from lying to sitting on the edge, the route
     * reversed; it lies down from sitting when absent.
     */
    rise?: boolean;

    /** The instant the body leaves its entry. */
    start: Instant;

    /**
     * The instants the body arrives in each posture after its entry, each
     * after the previous one:
     *
     * - lying down on the back: on the side, then on the back;
     * - lying down on the side: on the side;
     * - rising from the back: on the side, then seated;
     * - rising from the side: seated.
     *
     * The last posture holds to the act's end.
     */
    times: readonly Instant[];
  }

  /**
   * A roll with a crouch, a full turn over the back and a rise to standing.
   *
   * @template Instant The instants the phases name.
   */
  export interface IRoll<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases; the base lasts as long as they do. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The instant when the body begins to crouch. */
    start: Instant;

    /** The instant when the tuck is reached and the turn begins. */
    tucked: Instant;

    /** The instant when the body finishes turning and starts to rise. */
    rolled: Instant;

    /** The instant when the body has risen. It stays standing from here. */
    risen: Instant;

    /** The direction along the entry heading; `forward` when absent. */
    direction?: "forward" | "backward";
  }

  /**
   * A chest-up crawl on the hands and feet between named instants.
   *
   * @template Instant The instants the phases name.
   */
  export interface ICrabWalk<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  >
    extends IAutoMovieMotionHumanCrabWalk.IParams {
    /** The act's phases; the base lasts as long as they do. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The instant the body starts to settle onto its hands and feet. */
    start: Instant;

    /** The instant the body finishes settling and starts travelling. */
    settled: Instant;

    /** The instant the body arrives and keeps the final contacts. */
    arrived: Instant;
  }

  /** Timing data for a chest-up crawl on its own clock. */
  export interface ICrabWalkTiming {
    /** The time to settle onto the four supports. */
    settle: IAutoMovieMotionHumanPhases.Length;

    /** How long each whole stride cycle takes, varied once per occurrence. */
    cycle: IAutoMovieMotionHumanVariation.IRange;
  }

  /** The phases and base of a chest-up crawl on its own clock. */
  export interface IPreparedCrabWalk {
    /** The crawl's clock, through settling, arrival and its end. */
    phases: IAutoMovieMotionHumanPhases<"start" | "settled" | "arrived" | "end">;

    /** The base part that carries the body on its hands and feet. */
    base: IAutoMovieMotionHumanPreparedPart;
  }

  /** The phases and base of a leg-first car entry on its own clock. */
  export interface IPreparedCarEntry {
    /**
     * The entry's clock: the trailing foot's step beside the sill (`pivot`),
     * the leading leg in (`leadIn`), the pelvis on the seat (`seated`) and the
     * trailing leg in, at its end (`swung`).
     */
    phases: IAutoMovieMotionHumanPhases<
      "start" | "pivot" | "leadIn" | "seated" | "swung" | "end"
    >;

    /** The base part that carries the body from standing onto the seat. */
    base: IAutoMovieMotionHumanPreparedPart;
  }

  /** The base part a refused car entry keeps, and its last second. */
  export interface ICarEntryFallback {
    /** Seconds through the end of the prepared base part. */
    end: number;

    /** The base part that carries the body from standing onto the seat. */
    base: IAutoMovieMotionHumanPreparedPart;
  }

  /** The phases and base of a seated ride on a moving support. */
  export interface IPreparedSeatedRide {
    /** The ride's clock: one fixed `riding` span from `start` to `end`. */
    phases: IAutoMovieMotionHumanPhases<"start" | "riding" | "end">;

    /**
     * The base part that carries the seated body with the support, with any
     * hands on their grips and feet on their moving rests.
     */
    base: IAutoMovieMotionHumanPreparedPart;
  }

  /** Signed seat-bearing clearances at a bounded height correction. */
  export interface ISeatHeight {
    /** Lower trial, metres. Its clearance must be zero or negative. */
    low: ISeatHeightSample;

    /** Upper trial, metres. Its clearance must be positive. */
    high: ISeatHeightSample;

    /** The seat's signed clearance at a trial height, metres. */
    clearance(height: number): number;

    /** Height resolution, metres. */
    tolerance: number;
  }

  /** One already evaluated support-height trial. */
  export interface ISeatHeightSample {
    /** The trial height correction, metres. */
    height: number;

    /** The seat's signed clearance at that height, metres. */
    clearance: number;
  }

  /** The motion and clock available from a fitted seat transition. */
  export interface ISeatingPrefix {
    /** Seconds through the end of the prepared motion. */
    end: number;

    /** The approach, descent or mount, and supporting posture. */
    part: IAutoMovieMotionHumanPreparedPart;

    /** Read the supporting posture at a second on the prepared clock. */
    read: IAutoMovieMotionHumanPreparedPosture["read"];
  }

  /** One prepared descent and its complete clock. */
  export interface IPreparedSeating extends ISeatingPrefix {
    /** The committed, bearing and seated instants the prepared motion meets. */
    times: ISeatTimes;

    /** The event where the seat first bears the body. */
    decisive?: string;
  }

  /** The fitted seat transition's instants, in seconds. */
  export interface ISeatTimes {
    /** The second the body commits to sitting. */
    commit: number;

    /** The second the seat first bears the body. */
    contact: number;

    /** The second the body finishes settling onto the seat. */
    seated: number;

    /** The second the seated hold ends. */
    end: number;
  }

  /** An authored placement of the settle and hold on the action's clock. */
  export interface ISeatClock {
    /** The second the body finishes settling onto the seat. */
    seated: number;

    /** The end of the seated hold, in seconds. */
    end: number;

    /** If given, admit only a transition with this commitment second. */
    commit?: number;

    /** The requested descent contact, or an assertion for a fitted mount. */
    contact?: number;
  }

  /** `sitDown`'s inputs. */
  export interface ISitDown<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The act's instants. */
    times: ISitDownAt<Instant>;

    /** The seat: a described one, or a frame such as a partner's `lap`. */
    seat: IAutoMovieMotionHumanSeated.ISeat | IAutoMovieMotionFrameTarget;

    /** How the trunk rests once seated; `upright` when absent. */
    back?: "upright" | "lean" | "slump";

    /** The legs once seated; `parallel` when absent. */
    legs?: "parallel" | "crossed";
  }

  /** `sitDown`'s instants. */
  export interface ISitDownAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The trunk leans farthest forward; wherever the balance needs it when absent. */
    forward?: Instant;

    /** The seat bones touch. */
    contact: Instant;

    /** The body has settled on the seat. */
    seated: Instant;

    /** The left foot has landed across the right one, with `legs` `crossed`. */
    crossed?: Instant;
  }

  /** `measureSit`'s inputs. */
  export interface IMeasureSit extends IMeasureManner {
    /** The seat. */
    seat: IAutoMovieMotionHumanSeated.ISeat;
  }

  /** A measure's manner. */
  export interface IMeasureManner {
    /** The manner; the performer's own when absent. */
    manner?: IAutoMovieMotionManner;
  }

  /** How long sitting down takes (`measureSit`). */
  export interface ISitMeasure {
    /** The descent, seconds. */
    descent: number;

    /**
     * The share of the descent at which the seat bones touch, 0 to 1.
     * @minimum 0
     * @maximum 1
     */
    contact: number;

    /**
     * The share of the descent the feet's adjustment takes, 0 to 1.
     * @minimum 0
     * @maximum 1
     */
    across: number;

    /** The leg cross after sitting, seconds. */
    cross: number;
  }

  /** `standUp`'s inputs. */
  export interface IStandUp<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The act's instants. */
    times: IStandUpAt<Instant>;

    /** Where the hands push off; `thighs` when absent. */
    push?: "thighs" | "armrests" | "none";

    /** Which way the body faces once standing; `front` when absent. */
    to?: "front" | "left" | "right";
  }

  /** `standUp`'s instants. */
  export interface IStandUpAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The seat bones leave the seat. */
    seatOff: Instant;

    /** The body stands. */
    standing: Instant;
  }

  /** `kneelDown`'s inputs. */
  export interface IKneelDown<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The act's instants. */
    times: IKneelDownAt<Instant>;

    /** One knee, both upright, or both with the hips back on the heels. */
    knees: "one" | "both" | "sitBack";

    /** The knee that lands first. */
    lead: AutoMovieHumanSide;

    /** Rest each palm on its raised or kneeling thigh; the hands stay free when absent. */
    hands?: "thigh";

    /** A palm that bears on a fixed face once the body has settled; none when absent. */
    palm?: IKneelDownPalm<Instant>;

    /** Where the first knee lands; straight under its hip when absent. */
    on?: IAutoMovieMotionFrameTarget | IAutoMovieMotionTarget;
  }

  /** An independent, fixed floor face for a kneeling palm. */
  export interface IKneelDownPalm<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The free hand that lands. */
    side: AutoMovieHumanSide;

    /** The fixed prop whose face lies on the ground plane. */
    prop: string;

    /** The prop's finite surface affordance, with local +Y pointing up. */
    site: string;

    /** The palm lands after `times.settled` and bears through the end. */
    arrival: Instant;
  }

  /** `kneelDown`'s instants. */
  export interface IKneelDownAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The first knee's foot leaves its stance to step back. */
    start: Instant;

    /** Its toes land behind the body. */
    stepped: Instant;

    /** The first knee touches the floor. */
    contact: Instant;

    /** The second knee touches the floor; needed for both knees. */
    second?: Instant;

    /** The body has settled. */
    settled: Instant;

    /** The way back up; the body stays kneeling when absent. */
    back?: IKneelBackAt<Instant>;
  }

  /** The instants of a rise back from kneeling. */
  export interface IKneelBackAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The second knee leaves the floor; needed for both knees. */
    second?: Instant;

    /** The first knee leaves the floor. */
    start: Instant;

    /** The first knee's foot leaves the floor to step back up. */
    step: Instant;

    /** The body stands. */
    end: Instant;
  }

  /** `scoot`'s inputs. */
  export interface IScoot<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The act's instants. */
    times: IScootAt<Instant>;

    /** Metres along the seat, positive toward `side`. */
    by: number;

    /** The side the shift runs toward; the right when absent. */
    side?: AutoMovieHumanSide;
  }

  /** `scoot`'s instants. */
  export interface IScootAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The seat bones lift. */
    seatOff: Instant;

    /** The seat bones set down. */
    seatContact: Instant;
  }

  /** `brace`'s inputs. */
  export interface IBrace<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The instant the brace is set. */
    time: Instant;

    /** What the brace meets; `impact` when absent. */
    kind?: "impact" | "push" | "catchBody";

    /** Distinct stationary pads for both palms, which bear from `time` onward. */
    palms?: Readonly<Record<AutoMovieHumanSide, IBracePad>>;
  }

  /** A finite named prop face with its outward normal on local +Y. */
  export interface IBracePad {
    /** The fixed prop's subject. */
    prop: string;

    /** The pad's surface affordance id. */
    site: string;
  }

  /** `lower`'s inputs. */
  export interface ILower<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The act's instants. */
    times: IDescentAt<Instant>;

    /** The hand's target. */
    goal: IAutoMovieMotionFrameTarget;

    /** The reaching hand; the right when absent. */
    hand?: AutoMovieHumanSide;

    /** The strategy; `auto` when absent. */
    strategy?: "auto" | "stoop" | "semiSquat" | "squat";

    /** The free hand that braces on its thigh; none when absent. */
    brace?: AutoMovieHumanSide;
  }

  /** `nestle`'s inputs. */
  export interface INestle<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The partner's subject. */
    partner: string;

    /** This body's region brought to the partner. */
    region: AutoMovieHumanoidRegion;

    /** The partner's region it lies against. */
    partnerRegion: AutoMovieHumanoidRegion;

    /** The gap left, metres; the skin's contact when absent. */
    gap?: number;

    /** The slide starts. */
    start: Instant;

    /** The body rests against the partner. */
    end: Instant;
  }

  /**
   * Settle into a posture in a live frame (`AutoMovieMotionHumanBase.settle`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ISettle<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /**
     * The posture to reach, expressed in `frame`. Its root is in the frame's
     * metres, +Y the frame's outward normal. Its yaw, pitch and roll are
     * degrees after the frame's rotation; its joints are clinical degrees. Zero
     * root and angles land the root on the frame's origin, facing its +Z.
     */
    posture: IAutoMovieMotionHumanPosture;

    /**
     * The frame the posture is expressed in, read live at every second, so a
     * site on a moving entity carries the body with it; the world frame for a
     * fixed place.
     */
    frame: IAutoMovieMotionFrameTarget;

    /**
     * Points the root passes through on the way, in order, each a frame target
     * whose origin is read at its own second; the seconds split the window
     * evenly. A direct minimum-jerk trajectory when absent.
     */
    via?: readonly IAutoMovieMotionFrameTarget[];

    /**
     * The instant the body leaves the posture it had before. An opening at
     * action time zero keeps the entry's world root velocity.
     */
    start: Instant;

    /**
     * The instant the body holds the posture, later than `start`. From then
     * on it rides the frame.
     */
    end: Instant;
  }

  /** The instants of a descent and its return. */
  export interface IDescentAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The descent starts. */
    start: Instant;

    /** The body is deepest. */
    deepest: Instant;

    /** The body is back up. */
    end: Instant;
  }

  /** `dip`'s inputs. */
  export interface IDip<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The act's instants. */
    times: IDescentAt<Instant>;

    /**
     * Metres the hips lower, positive.
     * @exclusiveMinimum 0
     */
    depth: number;
  }

  /** `footwork`'s inputs. */
  export interface IFootwork<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The footwork starts. */
    start: Instant;

    /** The footwork ends. */
    end: Instant;

    /** The footfalls, in order. */
    steps: readonly IFootfall<Instant>[];

    /** Hip depths at instants; none when absent. */
    sink?: readonly ISink<Instant>[];

    /**
     * Shifts of the hips toward one foot at instants, over the feet then
     * standing: a weight shift or sway without a step. Centred between the
     * feet when absent.
     */
    weight?: readonly IWeight<Instant>[];

    /** The hips dipping and rising over the planted feet; none when absent. */
    bounce?: IAutoMovieMotionHumanBaseBounce<Instant>;

    /**
     * Swing clearance above the floor in metres, a share of stature or a
     * distance in the performer's measures. A swing without an explicit lift
     * requires a sourced step.clearance in metres. A slide or a foot that
     * stays planted needs no swing clearance.
     */
    lift?:
      | number
      | { stature: number }
      | Omit<IAutoMovieMotionFrameTargetProportional.IDistance, "from">;

    /** The prop the feet stand on; the ground when absent. */
    on?: string;
  }

  /** One footfall of `footwork`. */
  export interface IFootfall<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The foot. */
    side: AutoMovieHumanSide;

    /** The foot lifts off; the previous footfall's instant when absent. */
    leave?: Instant;

    /** The foot lands. */
    time: Instant;

    /**
     * The bearing point: origin on it, +Y its normal, +Z the foot's heading. A
     * frame on the performer's own body is read as the action is entered.
     */
    target: IAutoMovieMotionFrameTarget;

    /** Keep the foot's entered attitude instead of the target's; false when absent. */
    kept?: boolean;

    /** The sole point that bears; `ball` when absent. */
    point?: "ball" | "heel" | "sole" | "toe";

    /**
     * Metres from the target within which a planted foot keeps its plant
     * instead of stepping. The foot always steps when absent.
     *
     * @minimum 0
     */
    stay?: number;

    /** Slide along the floor to the target instead of swinging; false when absent. */
    slide?: boolean;

    /** Raise the heel over the planted forefoot before a swing. Requires a preceding stance. */
    forefoot?: boolean;
  }

  /** A hip depth at an instant of `footwork`. */
  export interface ISink<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The instant. */
    time: Instant;

    /** How deep: metres the hips lower, or the flexion the knees reach. */
    depth: IAutoMovieMotionHumanTrunk.Depth;
  }

  /** A shift of the hips toward one foot at an instant of `footwork`. */
  export interface IWeight<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The instant. */
    time: Instant;

    /** The foot the hips shift toward. */
    side: AutoMovieHumanSide;

    /**
     * How far, 0 to 1: 0 centred between the feet, 1 the hips' midpoint over
     * that foot's ankle. A distance instead is how far they travel from the
     * centre, up to that ankle.
     * @minimum 0
     * @maximum 1
     */
    share:
      | number
      | IAutoMovieMotionHumanQuantity
      | Omit<IAutoMovieMotionFrameTargetProportional.IDistance, "from">;
  }

  /** `fly`'s inputs. */
  export interface IFly<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /**
     * The route of the root, world metres, at least two points.
     *
     * @minItems 2
     */
    route: readonly IAutoMovieVector3[];

    /** The flight starts. */
    start: Instant;

    /** The flight ends. */
    end: Instant;

    /** Plant both feet at the route's end; false when absent. */
    land?: boolean;
  }

  /** `lap`'s inputs. */
  export interface ILap<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The act's instants. */
    times: ISitDownAt<Instant>;

    /** The seated partner's subject. */
    partner: string;
  }

  /**
   * A body borne on any of its parts (`AutoMovieMotionHumanBase.support`).
   *
   * Use it for keyed exercise postures over the contacts that bear them: a
   * plank on forearms and toes, a wall sit on the back. Hold a load with
   * `AutoMovieMotionHumanCustody.carry` over the same window. Use it for an
   * inchworm: hand and foot contacts that open and close in turn.
   *
   * @template Instant The instants the phases name.
   */
  export interface ISupport<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /**
     * The supports, at least one open at every second outside the declared
     * flights. The entered supports bear the body until the first of them opens.
     */
    contacts: readonly ISupportContact<Instant>[];

    /** A hand or foot held in the frame of another part of this body. */
    selfContacts?: readonly ISelfSupportContact<Instant>[];

    /**
     * Whole-body postures passed through, in time order; the fit stays nearest
     * them where the supports allow. The entry posture throughout when absent.
     */
    keys?: readonly ISupportKey<Instant>[];

    /**
     * `static` keeps the centre of mass over the supports at every key;
     * `free` leaves it, for a moving or held body. `static` when absent.
     */
    balance?: "static" | "free";

    /** The base the act ends on; read from the last supports when absent. */
    ends?: Kind;

    /**
     * Intervals no contact bears: a hop on the spot, a jumping jack's or a
     * skipping rope's flight. None when absent.
     */
    flights?: readonly ISupportFlight<Instant>[];
  }

  /**
   * A relative limb goal held over a keyed posture. A contact contributes no
   * external support. A pose goal places the limb without publishing contact.
   *
   * @template Instant The instants the phases name.
   */
  export interface ISelfSupportContact<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** A rigid hand or foot point. The wrist origin is available to pose goals. */
    effector:
      | IAutoMovieMotionHumanEffectorHand
      | IAutoMovieMotionHumanEffectorFoot
      | (Omit<IAutoMovieMotionHumanEffectorHand, "surface"> & { point: "wrist" });

    /**
     * Which bone carries the target and where it lies in that bone's frame, or
     * a frame on this body, such as a `segmentSkin` station.
     */
    on:
      | IAutoMovieMotionFrameTarget
      | IAutoMovieMotionFrameTargetProportional
      | {
          bone: AutoMovieHumanoidBone;
          /** Position in the bone's rest frame, metres. */
          point: IAutoMovieVector3;
          /** Outward normal in the bone's rest frame, opposite the contacting surface. */
          normal?: IAutoMovieVector3;
        };

    /** First fitted instant. */
    start: Instant;

    /** Last fitted instant. It may equal the first instant. */
    end: Instant;

    /** Whether the fit publishes a physical contact. `contact` when absent. */
    role?: "contact" | "pose";
  }

  /**
   * One interval a supported body flies, between a take-off and a landing
   * (`ISupport.flights`). The root leaves the supports at `start` from where
   * the fit places it with the supports that end there and lands at `end`
   * where the fit places it with the supports that start there, on the
   * ballistic arc of standard gravity between the two (rising to its apex
   * `g t² / 8` above their chord over a flight of `t` seconds); the joints
   * pass from the take-off posture through any keys inside to the landing
   * posture, none of which may `stop`. The push before the take-off rises
   * into the arc's launch rate and the landing's absorption sinks from its
   * touchdown rate; a keyed root that cannot is refused on the flight. Across
   * the floor the root runs the chord, its rate at the take-off, the apex and
   * the landing the harmonic mean of its travel on either side, so the push
   * and the absorption join the flight without reversing.
   *
   * @template Instant The instants the phases name.
   */
  export interface ISupportFlight<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The take-off: every contact bearing before it ends here. */
    start: Instant;

    /** The landing: the contacts bearing after it start here. */
    end: Instant;
  }

  /**
   * One support and the window it bears over.
   *
   * @template Instant The instants the phases name.
   */
  export interface ISupportContact<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The body part that bears. */
    effector: ISupportEffector;

    /**
     * Where it bears: the origin is the contact point, +Y out of the surface. A
     * described seat bears the seat bones at the depth the thighs allow. When
     * absent, a part borne from the start stays where it was entered, and a part
     * that lands later meets the ground where the posture of that instant, or
     * the first one stated after it while the part bears, brings it. A frame on
     * the performer's own body, or on the prop whose point bears here, is read
     * as the action is entered and names the surface then under it.
     */
    target?:
      | IAutoMovieMotionFrameTarget
      | IAutoMovieMotionFrameTargetProportional
      | IAutoMovieMotionTarget
      | IAutoMovieMotionHumanBaseSupportSeat<Instant>;

    /**
     * The instant whose posture decides how far ahead of or behind the target
     * the part lands, along the entered heading: a foot stepping back lands
     * where the coming stance needs it. It lands on the target when absent.
     */
    strideFor?: Instant;

    /**
     * `grip` closes a hand; `bear` presses; `pivot` turns a foot about a
     * fixed heel or ball. `bear` when absent.
     */
    kind?: "bear" | "grip" | "pivot";

    /** The instant it lands; borne from the act's start when absent. */
    start?: Instant;

    /**
     * The instant it leaves; borne to the act's end when absent. A limb that
     * bears elsewhere from this same instant leaves in time to get there.
     */
    end?: Instant;

    /**
     * Metres a foot or a hand lifts clear between the part's contact before
     * this one and this one. A posture key between the two states the part's
     * pose there instead. Require a finite lift when an intervening swing would
     * otherwise lack a clearance.
     *
     * @minimum 0
     */
    lift?: number;

    /**
     * The instant the part is lifted highest on its way to this contact,
     * between its last release and `start`. Halfway between the two when
     * absent.
     */
    apex?: Instant;

    /**
     * The turn of the landed part about the target's +Y, degrees, positive
     * toward the performer's left: a foot set down with its toes turned out.
     * The part takes the target's own heading when absent.
     */
    heading?: number;

    /**
     * How the part moves over the surface while it bears. It stays where it
     * landed when absent.
     */
    travel?: IAutoMovieMotionHumanContactTravel;

    /**
     * The surface's static friction coefficient, 0 or more. Unchecked when
     * absent.
     */
    friction?: number;

    /**
     * The share of body weight this support takes. When all supports are
     * new and none states a load, they share the weight equally. For
     * example, two hands taking the full weight on a bar each bear half.
     * A continuing grip preserves its incoming load unless an explicit
     * load changes it.
     *
     * Record a load-bearing grip's share on the prepared contact. A grip
     * window without a load carries no body weight.
     */
    load?: ISupportLoad<Instant>;
  }

  /**
   * A stated share of the body's weight on one support.
   *
   * @template Instant The instants the phases name.
   */
  export interface ISupportLoad<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /**
     * The share of body weight, between 0 and 1.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    share: number;

    /** The weight comes on; as the support lands when absent. */
    start?: Instant;

    /** The weight comes off; as the support leaves when absent. */
    end?: Instant;
  }

  /** A support sequence whose stances and transfer times determine the keys. */
  export interface ISupportStances extends IAutoMovieMotionHumanSupport.IParams {
    /** Extend the solved events using the position of each stance's keys. */
    eventsOf?(
      events: readonly IAutoMovieMotionEvent[],
      stances: readonly ISupportStanceEvents[],
    ): IAutoMovieMotionEvent[];

    /**
     * The ways into the first stance, by the rest the performer is entered in.
     * The body goes straight to the first stance when absent or when no route
     * matches.
     */
    enter?: readonly IAutoMovieMotionHumanEnteredRoute[];

    /** The base the final stance enters. */
    ends?: IAutoMovieMotionHumanBase;
  }

  /** Event positions of a stance's final key and its optional set-down key. */
  export interface ISupportStanceEvents {
    /** The index of the stance's final key among the solved events. */
    stance: number;

    /** The index of its set-down key; `undefined` when it sets nothing down. */
    bear: number | undefined;
  }

  /** A body part that can support the body. */
  export type ISupportEffector =
    | IAutoMovieMotionHumanEffector
    | IAutoMovieMotionHumanBaseSupportRegion;

  /**
   * A posture a supported body passes through.
   *
   * @template Instant The instants the phases name.
   */
  export interface ISupportKey<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The instant of the posture. */
    time: Instant;

    /**
     * The body's tilt and turn and its joint angles, degrees. Joints it leaves
     * out follow from the supports. A lying body that turns over keeps its head
     * end where it lies. `entered` is the posture the action was entered in.
     */
    posture:
      | IAutoMovieMotionHumanExerciseKey.IKey
      | IAutoMovieMotionHumanExerciseKey.IShape
      | IAutoMovieMotionHumanPose.IBodyShape
      | "entered";

    /**
     * Take the posture as its reflection through the body's midplane, so that a
     * movement authored for the right side is done on the left. As authored when
     * absent.
     */
    mirrored?: boolean;

    /**
     * A frame whose heading the body faces there, such as the seat it turns its
     * back to. `posture` gives the turn when absent.
     */
    facing?: IAutoMovieMotionFrameTarget;

    /** Included angles between displayed landmarks fitted at this instant, degrees. */
    angles?: readonly IAutoMovieMotionHumanFitGoals.IAngle[];

    /** Where the centre of mass lies; over the supports as `balance` says when absent. */
    centre?: IAutoMovieMotionHumanPose.IFitCentre;

    /**
     * Whether the centre of mass stays over the supports at this instant
     * (`static`) or the body tips off them there (`free`), as in a fall. The
     * whole support's `balance` when absent.
     */
    balance?: "static" | "free";

    /** Whether the body stops there. Omission stops at contact boundaries and passes elsewhere. */
    stop?: boolean;
  }

  /**
   * A crawl down from standing (`AutoMovieMotionHumanBase.crawlDown`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ICrawlDown<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The body leaves its stance. */
    start: Instant;

    /** The palms land. */
    palms: Instant;

    /** The body rests in the posture. */
    end: Instant;

    /** Hands and knees, or face down; `quadruped` when absent. */
    posture?: "quadruped" | "prone";
  }

  /**
   * A roll along the ground (`AutoMovieMotionHumanBase.tumble`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ITumble<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /**
     * What the body turns about: its length (`long`), a side-to-side axis
     * (`transverse`) or the vertical through its support (`vertical`).
     */
    axis: "long" | "transverse" | "vertical";

    /**
     * Turns, nonzero. A positive turn rolls toward the left (`long`), forward
     * (`transverse`) or to the left (`vertical`). 0.5 turns a lying body over.
     * A place instead takes the whole half turns that bring the pelvis to it.
     */
    turns: number | ITumbleTo;

    /** The part a vertical spin pivots on, such as `crown`; the back when absent. */
    on?: AutoMovieHumanoidRegion;

    /** The body leaves its entry for the turning shape; at `start` when absent. */
    leave?: Instant;

    /** The turn starts. */
    start: Instant;

    /** The turn ends; the body rests from here unless it rises. */
    end: Instant;

    /** The body has risen to standing. It stays on the ground when absent. */
    risen?: Instant;

    /** The whole-body shape it turns in; its entry shape when absent. */
    posture?:
      | IAutoMovieMotionHumanExerciseKey.IKey
      | IAutoMovieMotionHumanExerciseKey.IShape;

    /**
     * The inclined ground it rolls down: +Y out of the ground. The floor under
     * the body when absent.
     */
    slope?: IAutoMovieMotionFrameTarget;
  }

  /** The place a lying body rolls to. */
  export interface ITumbleTo {
    /** Where the pelvis comes to rest, world metres; its height is ignored. */
    to: IAutoMovieVector3;

    /** The position it rests in; whichever the turns reach when absent. */
    ends?: "supine" | "prone";
  }

  /**
   * A slide along the ground to a friction stop
   * (`AutoMovieMotionHumanBase.slide`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ISlide<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The body bearing. The two side options need a prepared approach. */
    part:
      | "soles"
      | "seat"
      | "back"
      | "front"
      | "leftHip"
      | "rightHip"
      | "leftSide"
      | "rightSide";

    /**
     * The inclined plane slid on, its origin on the ground and local +Y up from
     * it, which gravity draws the body down; level ground when absent.
     */
    plane?: IAutoMovieRigidTransform;

    /** The body lands on the part. */
    start: Instant;

    /** Start of the prepared airborne approach that lands at `start`. */
    approach?: Instant;

    /** The slide is over, at or after any friction stop. */
    end: Instant;

    /**
     * World metres per second for an entered bearing. The entering motion's
     * velocity when absent. A prepared approach supplies its own tangent.
     */
    velocity?: IAutoMovieVector3;

    /**
     * The sliding friction coefficient, positive.
     * @exclusiveMinimum 0
     */
    friction: number;
  }

  /**
   * A glide on a deck, runners or edges (`AutoMovieMotionHumanBase.glide`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IGlide<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** What the body glides on. */
    on: IGlideOn<Instant>;

    /**
     * Knee flexion the stance sinks to, degrees, 0 to 110; 30 when absent.
     * @minimum 0
     * @maximum 110
     */
    crouch?: number;
  }

  /** What a glide stands on. */
  export type IGlideOn<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > =
    | IAutoMovieMotionHumanBaseGlideDeck
    | IAutoMovieMotionHumanBaseGlideRunner<Instant>
    | IAutoMovieMotionHumanBaseGlideEdge<Instant>
    | IAutoMovieMotionHumanBaseGlideBody<Instant>;

  /**
   * The travel of a body on runners it wears.
   *
   * @template Instant The instants the phases name.
   */
  export interface IGlideTravel<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** Each worn runner's contact site. */
    feet: IFeet;

    /**
     * Ground points of the path after the entry, world metres, at least one.
     *
     * @minItems 1
     */
    path: readonly IAutoMovieVector3[];

    /**
     * Speed cap in metres per second, positive.
     * @exclusiveMinimum 0
     */
    speed: number;

    /** The glide starts. */
    start: Instant;

    /** The glide ends. */
    end: Instant;

    /** Whether the body brakes to rest by `end`. Defaults to false. */
    stop?: boolean;

    /** Foot pushes in time order. Each foot returns before the next push. */
    strokes?: readonly IGlideStroke<Instant>[];
  }

  /**
   * One push of a glide, such as a skating stroke.
   *
   * @template Instant The instants the phases name.
   */
  export interface IGlideStroke<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The foot that pushes off. */
    side: AutoMovieHumanSide;

    /** The push starts. */
    start: Instant;

    /** The pushing foot is back under the body. */
    end: Instant;
  }

  /** A line or sail that pulls a gliding body. */
  export interface IGlidePull {
    /** Where the line leads: the boat, the kite or the boom. */
    toward: IAutoMovieMotionFrameTarget;

    /** The pull, newtons, 0 or more. */
    newtons: number;
  }

  /**
   * A weightless drift between a push-off and a catch
   * (`AutoMovieMotionHumanBase.coast`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ICoast<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The push that starts the drift; the body already drifts when absent. */
    push?: ICoastPush<Instant>;

    /** The hold that stops the drift; the body drifts on when absent. */
    catch?: ICoastCatch<Instant>;

    /** Turns about the body's own axes during the drift; none when absent. */
    spin?: IAutoMovieVector3;
  }

  /**
   * A weightless push-off.
   *
   * @template Instant The instants the phases name.
   */
  export interface ICoastPush<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /**
     * The hands and feet that push, at least one, each on its surface.
     *
     * @minItems 1
     */
    holds: readonly IHold[];

    /** The limbs start to extend. */
    start: Instant;

    /** The last limb leaves. */
    end: Instant;

    /**
     * The drift's world velocity, metres per second; the one that meets the
     * catch when absent.
     */
    velocity?: IAutoMovieVector3;
  }

  /**
   * A weightless catch.
   *
   * @template Instant The instants the phases name.
   */
  export interface ICoastCatch<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /**
     * The hands and feet that catch, at least one, each on its hold.
     *
     * @minItems 1
     */
    holds: readonly IHold[];

    /** The holds are met. */
    start: Instant;

    /** The body has stopped against the limbs. */
    end: Instant;
  }

  /** A swing from a bar, as `AutoMovieMotionHumanBase.measureSwing` takes it. */
  export interface IMeasureSwing {
    /**
     * Each hand's grip on the bar, ring or trapeze, at least one.
     *
     * @minItems 1
     */
    holds: readonly IHold[];

    /**
     * The swing's greatest angle from hanging, degrees, above 0 and below 180.
     * `giant` turns all the way round from the angle and the turning speed the
     * body is entered with. `entered` keeps the angle the body is entered at.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 180
     */
    amplitude: number | "giant" | "entered";

    /**
     * The point the body and what it holds turn about, such as a rope's anchor
     * above the hands. The grips when absent.
     */
    pivot?: IAutoMovieMotionFrameTarget;
  }

  /**
   * A swing from a bar, rings or a trapeze (`AutoMovieMotionHumanBase.swing`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ISwing<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IMeasureSwing, ISwingWindow<Instant> {}

  /** Put a prepared hanging swing on the caller's clock. */
  export interface ISwingWindow<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The passive swing starts at its turning point. */
    start: Instant;

    /** The swing ends. */
    end: Instant;

    /** Whether the hands let go at `to`; they hold on when absent. */
    release?: boolean;

    /** A controlled draw from entry to the turning point before `start`. */
    draw?: "forward" | "backward";

    /** Body shapes passed through, such as a tap; straight when absent. */
    keys?: readonly ISupportKey<Instant>[];
  }

  /** Constant horizontal prop motion declared by `Base.ropeTranslation`. */
  export interface IRopeTranslation {
    /** The anchor's world frame at film second zero. Its rotation stays fixed. */
    frame: IAutoMovieRigidTransform;

    /** Constant world velocity, metres per second, with a zero Y component. */
    velocity: IAutoMovieVector3;
  }

  /** A climb, as `AutoMovieMotionHumanBase.measureClimb` takes it. */
  export interface IMeasureClimb {
    /** The route. */
    route: IClimbRoute;

    /**
     * The hands available to climb, both when absent. A rigid vertical rope
     * or pole admits one hand with both feet locking the line. Ladder, branch
     * and overhead courses use both hands.
     */
    hands?: readonly AutoMovieHumanSide[];
  }

  /** A climbing route. */
  export type IClimbRoute =
    | IAutoMovieMotionHumanBaseClimbLadder
    | IAutoMovieMotionHumanBaseClimbBranches
    | IAutoMovieMotionHumanBaseClimbHands
    | IAutoMovieMotionHumanBaseClimbLine
    | IAutoMovieMotionHumanBaseClimbRope;

  /**
   * A climb along a route (`AutoMovieMotionHumanBase.climb`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IClimb<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant>, IMeasureClimb {
    /** The first limb leaves. */
    start: Instant;

    /** The last limb has landed. */
    end: Instant;
  }

  /** A swim, as `AutoMovieMotionHumanBase.measureSwim` takes it. */
  export interface IMeasureSwim {
    /** The stroke. */
    stroke: IAutoMovieMotionHumanSwim.Kind;

    /**
     * Hip waypoints after entry, in world metres, for surface front crawl or
     * butterfly. Keep them along the entered heading at the stroke's depth,
     * and finish a whole cycle. The stroke stays in place when this is absent.
     */
    path?: readonly IAutoMovieVector3[];

    /**
     * Whole cycles swum in place, at least 1; read only without a path.
     *
     * @minimum 1
     */
    cycles?: number;

    /** The water surface's world height, metres; the scene's when absent. */
    water?: number;
  }

  /**
   * A swim (`AutoMovieMotionHumanBase.swim`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ISwim<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant>, IMeasureSwim {
    /** The first stroke starts. */
    start: Instant;

    /** The last stroke has ended. */
    end: Instant;
  }

  /** Where each foot lands, on any frame. */
  export interface IFootTargets {
    /** The left foot's landing. */
    left: IAutoMovieMotionFrameTarget;

    /** The right foot's landing. */
    right: IAutoMovieMotionFrameTarget;
  }
}
