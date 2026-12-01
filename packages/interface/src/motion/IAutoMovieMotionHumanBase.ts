import type { IAutoMovieMotionHumanBaseSwung } from "./IAutoMovieMotionHumanBaseSwung";
import type { IAutoMovieMotionHumanBaseSwum } from "./IAutoMovieMotionHumanBaseSwum";
import type { IAutoMovieMotionHumanBaseClimbed } from "./IAutoMovieMotionHumanBaseClimbed";
import type { IAutoMovieMotionHumanBaseClimbRope } from "./IAutoMovieMotionHumanBaseClimbRope";
import type { IAutoMovieMotionHumanBaseClimbLadder } from "./IAutoMovieMotionHumanBaseClimbLadder";
import type { IAutoMovieMotionHumanBaseClimbHands } from "./IAutoMovieMotionHumanBaseClimbHands";
import type { IAutoMovieMotionHumanBaseClimbBranches } from "./IAutoMovieMotionHumanBaseClimbBranches";
import type { IAutoMovieMotionHumanBaseGlideRunner } from "./IAutoMovieMotionHumanBaseGlideRunner";
import type { IAutoMovieMotionHumanBaseGlideEdge } from "./IAutoMovieMotionHumanBaseGlideEdge";
import type { IAutoMovieMotionHumanBaseGlideDeck } from "./IAutoMovieMotionHumanBaseGlideDeck";
import type { IAutoMovieMotionHumanBaseSupportRegion } from "./IAutoMovieMotionHumanBaseSupportRegion";
import type { IAutoMovieMotionHumanExerciseKey } from "./IAutoMovieMotionHumanExerciseKey";
import type { IAutoMovieMotionHumanSwim } from "./IAutoMovieMotionHumanSwim";
import type { IAutoMovieMotionHumanMeasureFailure } from "./IAutoMovieMotionHumanMeasureFailure";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieHumanoidRegion } from "../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type {
  IAutoMovieMotionFrameTargetOffset,
} from "./IAutoMovieMotionFrameTargetOffset";
import type {
  IAutoMovieMotionFrameTargetSite,
} from "./IAutoMovieMotionFrameTargetSite";
import type {
  IAutoMovieMotionFrameTargetSurface,
} from "./IAutoMovieMotionFrameTargetSurface";
import type {
  IAutoMovieMotionHumanBasePlain,
} from "./IAutoMovieMotionHumanBasePlain";
import type {
  IAutoMovieMotionHumanBaseSeated,
} from "./IAutoMovieMotionHumanBaseSeated";
import type {
  IAutoMovieMotionHumanEffectorFoot,
} from "./IAutoMovieMotionHumanEffectorFoot";
import type {
  IAutoMovieMotionHumanEffectorHand,
} from "./IAutoMovieMotionHumanEffectorHand";
import type {
  IAutoMovieMotionHumanEffectorKnee,
} from "./IAutoMovieMotionHumanEffectorKnee";
import type {
  IAutoMovieMotionHumanEffectorPelvis,
} from "./IAutoMovieMotionHumanEffectorPelvis";
import type {
  IAutoMovieMotionHumanWalkFacingYaw,
} from "./IAutoMovieMotionHumanWalkFacingYaw";
import type { IAutoMovieMotionTarget } from "./IAutoMovieMotionTarget";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanCrabWalk } from "./IAutoMovieMotionHumanCrabWalk";
import type { IAutoMovieMotionHumanEntryState } from "./IAutoMovieMotionHumanEntryState";
import type { IAutoMovieMotionHumanFormation } from "./IAutoMovieMotionHumanFormation";
import type { IAutoMovieMotionHumanGait } from "./IAutoMovieMotionHumanGait";
import type { IAutoMovieMotionHumanGetUp } from "./IAutoMovieMotionHumanGetUp";
import type { IAutoMovieMotionHumanLieDown } from "./IAutoMovieMotionHumanLieDown";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanSeated } from "./IAutoMovieMotionHumanSeated";
import type { IAutoMovieMotionHumanWalkCadence } from "./IAutoMovieMotionHumanWalkCadence";
import type { IAutoMovieMotionHumanWalkGait } from "./IAutoMovieMotionHumanWalkGait";
import type { IAutoMovieMotionHumanWalkParams } from "./IAutoMovieMotionHumanWalkParams";
import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";

/**
 * What carries a body: the base axis of the grammar. A person stands, sits on a
 * seat, kneels, crouches, lies, leans on something or hangs from it, and every
 * act that leaves the root and the legs alone is performed on the base it is
 * entered on.
 *
 * An action that changes the base (sitting down, rising, kneeling, lying down,
 * mounting) declares the base it ends on in its plan
 * (`IAutoMovieMotionHumanActionPlan.base`). The performance passes it on as the
 * next action's entry (`IAutoMovieMotionHumanEntryState.base`) and keeps
 * passing it through every action that declares none, so a drink taken seated,
 * and the rise after it, still read the seat that was sat on.
 *
 * A seat that moves (a saddle, a vehicle's seat) is a seated base whose support
 * is the moving prop; the seat record is then where the seat was when it was
 * sat on.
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
    /** The carrying site, on any entity. */
    site: IAutoMovieMotionFrameTargetSite;

    /**
     * How the body rests on the site, the supports its contact windows record:
     * the seat bones (`seat`); the seat bones with both thighs on the carrier's
     * flanks (`astride`, a saddle or a motorcycle); both feet planted (`stand`,
     * on `site`, or each on its own site with `feet`); or none of its own
     * (`hang`, held by the law's grips).
     */
    posture: "seat" | "astride" | "stand" | "hang";

    /**
     * The share of the inverted-pendulum balance angle `atan(a_h / g)` the
     * trunk leans by against the site's horizontal acceleration, in [0, 1]: 0
     * rides rigidly, 1 leans fully. The `ride.leanShare` default when absent.
     */
    share?: number;

    /**
     * The share of the carrier's own pitch and roll since the action's start
     * the body leans against, in [0, 1]: the seat response that keeps a rider
     * upright while the horse rears or the deck rolls. None when absent.
     */
    attitude?: number;

    /**
     * Whether the site is read averaged over one period of the carrier's
     * `stride` cycle, centred on each second, so the body rides the carrier's
     * mean path while the back rises and falls under it, as a jockey's crouch
     * decouples (Pfau et al. 2009, Science 325:289). The site as it moves when
     * absent or false; a carrier publishing no `stride` cycle is refused as a
     * participant.
     */
    average?: boolean;

    /**
     * Each foot on its own moving site, the root carried at their midpoint
     * frame: standing across two horses (Roman riding), or on two moving
     * plates. Only with `stand`; both feet on `site` when absent.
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
   * A whole posture reached over a window, in a frame that may move: a body
   * draped over a saddle, a carried body lifted over its carrier
   * (`AutoMovieMotionHumanBase.settle`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ISettle<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /**
     * The posture to reach, expressed in `frame`: its root in the frame's
     * metres (+Y the frame's outward normal), its yaw, pitch and roll in
     * degrees composed after the frame's rotation, and its joints in clinical
     * degrees as they are. A posture with zero root and angles lands the root
     * on the frame's origin, facing its +Z.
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
     * The body before the settle, at a second since the action's start: the
     * base's posture before `from`, and the posture the body leaves, whose
     * movement fades out over the window (a body carried on its bearer until it
     * is set down). The entry posture, held still, when absent.
     *
     * @param seconds Seconds since the action's start, at most `to`.
     * @returns The posture at that second.
     *
     * @todo Delete: the context's `beneath` carries the body instead.
     */
    before?: (seconds: number) => IAutoMovieMotionHumanPosture;

    /** The instant the body leaves the posture it had before. */
    from: Instant;

    /**
     * The instant the body holds the posture, later than `from`; from then on
     * it rides the frame.
     */
    to: Instant;
  }

  /**
   * A body hung on hand and foot holds over an act
   * (`AutoMovieMotionHumanBase.hang`): a ladder, a rope, a tree, a climbing
   * wall, monkey bars.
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
     */
    stances: readonly IAutoMovieMotionHumanBase.IHangStance<Instant>[];

    /**
     * Whether the holds belong to one rigid frame the hands brace on (a ladder,
     * monkey bars, a climbing wall), so every stance keeps the body's roll
     * square to it and the pelvis centred over the holds. A rope or a branch
     * that gives leaves the roll to the solve. `false` when absent.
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
    at: Instant;

    /** The holds, at least one. */
    holds: readonly IAutoMovieMotionHumanBase.IHold[];

    /**
     * The limbs that let go of their holds in this stance and hang free,
     * bearing on nothing; none when absent.
     */
    free?: readonly IAutoMovieMotionHumanBase.IHoldEffector[];

    /**
     * The posture the stance's solve stays nearest, by the whole body's tilt in
     * degrees and the joints it names in clinical degrees: a hanging tuck with
     * the hips and knees drawn up clear of the floor below a rope. The entry's
     * posture when absent.
     */
    prefer?: IAutoMovieMotionHumanLieDown.IPose;

    /**
     * The heading the stance faces, degrees about +Y from the heading the act
     * was entered with, positive toward the performer's left: a quarter turn to
     * lie along a rope that ran across the body. The entry's heading when
     * absent.
     */
    turn?: number;
  }

  /** One hold of a stance: a hand, a foot or a knee bearing on a site. */
  export interface IHold {
    /** The body point that holds. */
    effector: IAutoMovieMotionHumanBase.IHoldEffector;

    /**
     * Where it bears: a site of the entity that owns it (a rung, a rail, a
     * hold, a branch, a rope's grip point), a frame offset from such a site, so
     * two hands can take one rung a shoulder's width apart, or the floor under
     * a point. The frame's origin is the contact point and its +Y the outward
     * normal.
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
     * dimensionless and positive, for a hold that bears without gripping (a
     * sole on a wall's face). While the hold carries the body alone, the line
     * from the effector to the hips must lean off the hold's outward normal by
     * no more than `atan(friction)`, a static stand-in for the contact force's
     * direction; the hang refuses a stance that leaves it. Unchecked when
     * absent.
     */
    friction?: number;
  }

  /**
   * Where a hang's hold bears: a site on an entity, a frame offset from one,
   * the support surface under a point (the floor a foot still stands on before
   * it takes the first rung), or a frame offset from that surface point (a
   * starting block's plate inclined on the floor behind a line, when no block
   * is staged). A surface hold and its offset are read once, at the act's
   * start: the offset frame's origin is the contact point and its +Y the normal
   * the effector presses against.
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

  /**
   * A seat in the world, as the sitting actions take one: enough for the action
   * that leaves it to know its height, its heading, which way off it is free
   * and where the sitter's feet and hands rest and hold. It is the sitting
   * actions' own seat record (`IAutoMovieMotionHumanSeated.ISeat`) narrowed to
   * those fields, so the two read the same.
   */
  export type ISeat = Pick<
    IAutoMovieMotionHumanSeated.ISeat,
    | "at"
    | "yaw"
    | "depth"
    | "workingSeat"
    | "back"
    | "astride"
    | "mount"
    | "footrests"
    | "armrests"
    | "handholds"
  >;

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
   * The base a body is on as it leaves an action at a share of it. Input props
   * of HumanBase.after. The action's declared base, the base it was entered on,
   * the supports open at the instant and the share of the action reached.
   */
  export type IAfterProps = {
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
    share: number;
  };

  /**
   * A route a body walks or runs in whole steps
   * (`AutoMovieMotionHumanBase.route`).
   */
  export interface IRoute {
    /**
     * Where the body arrives: a frame on the floor whose heading is the facing
     * on arrival. Read once, at the travel's opening second.
     */
    target: IAutoMovieMotionFrameTarget;

    /**
     * Use the gait's arrival heading from the last steps (`path`). The target
     * frame's heading sets the arrival when absent.
     */
    arrivalFacing?: "path";

    /**
     * Frames passed on the way, in order; only their positions are read. None
     * when absent.
     */
    via?: readonly IAutoMovieMotionFrameTarget[];

    /**
     * The pace: a walking pace (`slow`, `normal`, `fast`) walks and a running
     * pace (`jog`, `run`, `sprint`) runs; `normal` when absent.
     */
    pace?:
      | IAutoMovieMotionHumanGait.WalkPace
      | IAutoMovieMotionHumanGait.RunPace;

    /**
     * Where the chest faces while walking: along the path, toward a frame's
     * world position read at the route's opening, or at a fixed heading given
     * by `type: "yaw"` in degrees about world +Y (0 toward +Z). `path` when
     * absent. A run faces along its path. Use `arrivalFacing` separately to
     * choose how the gait ends.
     */
    facing?:
      | "path"
      | IAutoMovieMotionFrameTarget
      | IAutoMovieMotionHumanWalkFacingYaw;

    /**
     * The performer's manner the gait law steps in (its pace, tempo and
     * effort), as `AutoMovieMotionHumanPhases.sequence` takes it; the gait's
     * own when absent.
     */
    manner?: IAutoMovieMotionManner;

    /**
     * A styled gait of the route's own, field by field over the pace's gait: a
     * march's drill step, a sneak's lowered pelvis or a limp over a walking
     * pace, a drill's double time over a running one. The pace's gait alone
     * when absent.
     */
    gait?: Partial<IAutoMovieMotionHumanWalkGait>;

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
     * The moving prop the route is walked on (a wagon's bed, a deck), planned
     * on the prop as it stood at the route's start and carried by it, each foot
     * planted on the prop. The fixed floor when absent.
     */
    on?: IAutoMovieMotionHumanWalkParams.IOn;

    /**
     * Additional shoulder abduction as the arms swing, in [0, 30] degrees. Zero
     * when absent.
     */
    elbows?: number;

    /**
     * The step length as a multiple of the pace's own, in [0.6, 1.3]: a
     * stroll's long easy steps or a trudge's short ones. 1 when absent.
     */
    stride?: number;

    /**
     * The arm swing as a multiple of the pace's own, in [0, 2]: 0 holds the
     * arms still. 1 when absent.
     */
    armSwing?: number;
  }

  /**
   * A route measured before an act's phases are laid out
   * (`AutoMovieMotionHumanBase.route`), from the act's entry or from a stance
   * the act stands in before it walks.
   */
  export interface IRouteMeasure extends IRoute {
    /**
     * The standing posture the route sets out from instead of the act's entry:
     * a stance the act reaches before its first step, such as a helped person
     * risen from a chair before stepping to another seat. The body stands in it
     * at rest, both feet planted on the ground where the posture puts them, and
     * the gait law steps from there as from an entry. The act's entry when
     * absent.
     */
    stance?: IAutoMovieMotionHumanPosture;

    /**
     * A floor frame the body walks to and stops on before it walks on to
     * `target`, as a travel passes it at an instant (`ITravel.pass`): the route
     * in two legs, the second stepped from the stance the first arrived in. The
     * `via` frames are passed on the first leg. `seconds` measures both legs'
     * walking and `legs` each. One leg when absent.
     */
    pass?: IAutoMovieMotionFrameTarget;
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
    at: Instant;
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
    from: Instant;

    /**
     * The instant by which the body has arrived; at or after the route's
     * seconds past `from`.
     */
    to: Instant;

    /**
     * A frame the body stands on at an instant, as a helper keeps beside a
     * person at their step: the walk reaches it by `pass.at`, holds still on it
     * until then, and walks on to `target` from it, each leg as `route` with
     * `pass` measures it. One leg when absent.
     */
    pass?: IPass<Instant>;
  }

  /** A route's measure (`AutoMovieMotionHumanBase.route`). */
  export interface IRouted {
    /** Seconds from the first step to rest on the arrival frame. */
    seconds: number;

    /** Heel strikes of both feet, the closing step included. */
    steps: number;

    /** Seconds from the first step to the last heel strike. */
    lastFootfall: number;

    /**
     * Each leg's seconds from its first step to rest, for a route that passes a
     * frame (`IRouteMeasure.pass`); their sum is `seconds`. Absent for one
     * leg.
     */
    legs?: number[];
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
  export interface IFloorStage<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The floor posture. */
    posture: FloorPosture;

    /** The instant the body arrives in it. */
    at: Instant;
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
    from: Instant;

    /**
     * The floor postures in order, at least one, at rising instants after
     * `from`; the last is the position the body lies or sits in, held to the
     * act's end.
     */
    route: readonly IFloorStage<Instant>[];
  }

  /**
   * A stance a rise from the floor passes through
   * (`IAutoMovieMotionHumanGetUp.Stage`), or `palmsDown`: lying face down with
   * both palms pressed beside the chest, taking the upper body's weight before
   * the trunk leaves the floor.
   */
  export type RiseStage = IAutoMovieMotionHumanGetUp.Stage | "palmsDown";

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
    at: Instant;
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
    from: Instant;

    /**
     * The stances in order, at least one, at rising instants after `from`; the
     * last is `stood`, reached at the act's end.
     */
    route: readonly IRiseStage<Instant>[];

    /** The foot that steps ahead into a half kneel; the right when absent. */
    lead?: AutoMovieHumanSide;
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
    from: Instant;

    /**
     * The instants the body arrives in each posture after its entry, in order:
     * lying down on the back, on the side then on the back; lying down on the
     * side, on the side; rising from the back, on the side then seated; rising
     * from the side, seated. Each instant must follow the previous one. The
     * last posture holds to the act's end.
     */
    at: readonly Instant[];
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
    from: Instant;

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
    from: Instant;

    /** The instant the body finishes settling and starts travelling. */
    settled: Instant;

    /** The instant the body arrives and keeps the final contacts. */
    arrived: Instant;
  }
  /** `sitDown`'s inputs. */
  export interface ISitDown<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  >
    extends IProps<Instant> {
    /** The act's instants. */
    at: ISitDownAt<Instant>;

    /** The seat. */
    seat: IAutoMovieMotionHumanSeated.ISeat;

    /** How the trunk rests once seated; `upright` when absent. */
    back?: "upright" | "lean" | "slump";

    /** The legs once seated; `parallel` when absent. */
    legs?: "parallel" | "crossed";
  }

  /** `sitDown`'s instants. */
  export interface ISitDownAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The descent commits: the body leaves its stance. */
    commit: Instant;

    /** The seat bones touch the seat. */
    contact: Instant;

    /** The body has settled on the seat. */
    seated: Instant;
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

    /** The share of the descent at which the seat bones touch, 0 to 1. */
    contact: number;

    /** The share of the descent the feet's adjustment takes, 0 to 1. */
    across: number;

    /** The leg cross after sitting, seconds. */
    cross: number;
  }

  /** `standUp`'s inputs. */
  export interface IStandUp<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  >
    extends IProps<Instant> {
    /** The act's instants. */
    at: IStandUpAt<Instant>;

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

  /** How long standing up takes (`measureRise`). */
  export interface IRiseMeasure {
    /** The rise, seconds. */
    rise: number;

    /** The share of the rise at which the seat bones leave, 0 to 1. */
    seatOff: number;
  }

  /** `kneelDown`'s inputs. */
  export interface IKneelDown<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  >
    extends IProps<Instant> {
    /** The act's instants. */
    at: IKneelDownAt<Instant>;

    /** One knee or both. */
    knees: "one" | "both";

    /** The leading knee; the right when absent. */
    lead?: AutoMovieHumanSide;

    /** Where a hand braces; `free` when absent. */
    hands?: "thigh" | "floor" | "free";

    /** Where the leading knee lands; ahead of the body when absent. */
    on?: IAutoMovieMotionTarget;

    /** Rise from kneeling instead; false when absent. */
    rise?: boolean;
  }

  /** `kneelDown`'s instants. */
  export interface IKneelDownAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The leading knee touches the floor (leaves it when rising). */
    contact: Instant;

    /** The body has settled. */
    settled: Instant;
  }

  /** `measureKneel`'s inputs. */
  export interface IMeasureKneel extends IMeasureManner {
    /** One knee or both. */
    knees: "one" | "both";
  }

  /** How long kneeling down takes (`measureKneel`). */
  export interface IKneelMeasure {
    /** The descent, seconds. */
    descent: number;

    /** The share of the descent at which the leading knee touches, 0 to 1. */
    contact: number;

    /** The share at which the trailing knee touches; 1 for one knee. */
    second: number;
  }

  /** `scoot`'s inputs. */
  export interface IScoot<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  >
    extends IProps<Instant> {
    /** The act's instants. */
    at: IScootAt<Instant>;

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
  >
    extends IProps<Instant> {
    /** The instant the brace is set. */
    at: Instant;

    /** What the brace meets; `impact` when absent. */
    kind?: "impact" | "push" | "catchBody";

    /** Where the palms go; none when absent. */
    target?: IAutoMovieMotionTarget;
  }

  /** `lower`'s inputs. */
  export interface ILower<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  >
    extends IProps<Instant> {
    /** The act's instants. */
    at: IDescentAt<Instant>;

    /** The hand's target. */
    goal: IAutoMovieMotionFrameTarget;

    /** The reaching hand; the right when absent. */
    hand?: AutoMovieHumanSide;

    /** The strategy; `auto` when absent. */
    strategy?: "auto" | "stoop" | "semiSquat" | "squat";

    /** The free hand that braces on its thigh; none when absent. */
    brace?: AutoMovieHumanSide;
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
  >
    extends IProps<Instant> {
    /** The act's instants. */
    at: IDescentAt<Instant>;

    /** Metres the hips lower, positive. */
    depth: number;
  }

  /** `footwork`'s inputs. */
  export interface IFootwork<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  >
    extends IProps<Instant> {
    /** The footwork starts. */
    from: Instant;

    /** The footwork ends. */
    to: Instant;

    /** The footfalls, in order. */
    steps: readonly IFootfall<Instant>[];

    /** Hip depths at instants; none when absent. */
    sink?: readonly ISink<Instant>[];

    /** The swing's clearance over the floor, metres; a walking swing's when absent. */
    lift?: number;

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
    at: Instant;

    /** The bearing point: origin on it, +Y its normal, +Z the foot's heading. */
    target: IAutoMovieMotionFrameTarget;

    /** The sole point that bears; `ball` when absent. */
    point?: "ball" | "heel" | "sole" | "toe";

    /** Slide along the floor to the target instead of swinging; false when absent. */
    slide?: boolean;
  }

  /** A hip depth at an instant of `footwork`. */
  export interface ISink<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The instant. */
    at: Instant;

    /** Metres the hips lower, positive. */
    depth: number;
  }

  /** `fly`'s inputs. */
  export interface IFly<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  >
    extends IProps<Instant> {
    /** The route of the root, world metres, at least two points. */
    route: readonly IAutoMovieVector3[];

    /** The flight starts. */
    from: Instant;

    /** The flight ends. */
    to: Instant;

    /** Plant both feet at the route's end; false when absent. */
    land?: boolean;
  }

  /** `lap`'s inputs. */
  export interface ILap<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  >
    extends IProps<Instant> {
    /** The act's instants. */
    at: ISitDownAt<Instant>;

    /** The seated partner's subject. */
    partner: string;
  }

  /** `nestle`'s inputs. */
  export interface INestle<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  >
    extends IProps<Instant> {
    /** The partner's subject. */
    partner: string;

    /** This body's region brought to the partner. */
    region: AutoMovieHumanoidRegion;

    /** The partner's region it lies against. */
    partnerRegion: AutoMovieHumanoidRegion;

    /** The gap left, metres; the skin's contact when absent. */
    gap?: number;

    /** The slide starts. */
    from: Instant;

    /** The body rests against the partner. */
    to: Instant;
  }

  /** The crab walk's timing and shape (`AutoMovieMotionHumanBase.CRAB`). */
  export interface ICrab {
    /** Seconds the body takes to settle onto its four supports. */
    readonly SETTLE: number;

    /** A stride's length, in statures. */
    readonly STRIDE: number;

    /** One stride cycle, seconds. */
    readonly CYCLE: number;

    /** How far above the floor a planted palm's surface lies, metres. */
    readonly SKIN: number;

    /** How high a swinging hand or foot lifts, metres. */
    readonly LIFT: number;

    /** The trunk over the supports: `plain` and in a full `backbend`. */
    readonly SHAPES: Readonly<Record<"plain" | "backbend", ICrabShape>>;
  }

  /** One way of holding the trunk over a crab walk's four supports. */
  export interface ICrabShape {
    /** The whole body's pitch, degrees; negative tips it onto its back. */
    readonly pitch: number;

    /** The trunk's whole extension, degrees, shared among its bones. */
    readonly arch: number;

    /**
     * The neck's flexion, degrees: positive looks toward the feet, negative
     * hangs the head back.
     */
    readonly neck: number;
  }

  /** The floor roll's tuck and timing (`AutoMovieMotionHumanBase.ROLL`). */
  export interface IRollTuck {
    /** The tuck's joint angles, clinical degrees by bone. */
    readonly TUCK: Readonly<
      Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>>
    >;

    /** Seconds to crouch into the tuck and to rise from it. */
    readonly CROUCH: number;

    /** Seconds the turn takes. */
    readonly TURN: number;

    /** How many samples of the turn the root's travel is integrated over. */
    readonly SAMPLES: number;
  }

  /**
   * A body borne on any of its parts (`AutoMovieMotionHumanBase.support`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ISupport<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The supports, at least one open at every second. */
    contacts: readonly ISupportContact<Instant>[];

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

    /** Where it bears: the origin is the contact point, +Y out of the surface. */
    target: IAutoMovieMotionFrameTarget;

    /** `grip` closes a hand on the target; `bear` presses. `bear` when absent. */
    kind?: "bear" | "grip";

    /** The instant it lands; borne from the act's start when absent. */
    from?: Instant;

    /** The instant it leaves; borne to the act's end when absent. */
    to?: Instant;

    /** Metres the part lifts clear between two contacts; 0.05 when absent. */
    lift?: number;

    /**
     * The surface's static friction coefficient, 0 or more. Unchecked when
     * absent.
     */
    friction?: number;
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
    at: Instant;

    /** The body's tilt and turn and its joint angles, degrees. */
    posture: IAutoMovieMotionHumanExerciseKey.IKey;

    /** Whether the body stops there; it passes through when absent. */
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
    from: Instant;

    /** The palms land. */
    palms: Instant;

    /** The body rests in the posture. */
    to: Instant;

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
     */
    turns: number;

    /** The part a vertical spin pivots on, such as `crown`; the back when absent. */
    on?: AutoMovieHumanoidRegion;

    /** The turn starts. */
    from: Instant;

    /** The body is at rest. */
    to: Instant;

    /** The whole-body shape it turns in; its entry shape when absent. */
    posture?: IAutoMovieMotionHumanExerciseKey.IKey;

    /**
     * The inclined ground it rolls down: +Y out of the ground. The floor under
     * the body when absent.
     */
    slope?: IAutoMovieMotionFrameTarget;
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
    /** The part that bears the body. */
    part: "seat" | "back" | "front" | "leftHip" | "rightHip";

    /** The body lands on the part. */
    from: Instant;

    /** The body has stopped, at or after the friction stop. */
    to: Instant;

    /**
     * The velocity at `from`, world metres per second; the entering motion's
     * when absent.
     */
    velocity?: IAutoMovieVector3;

    /** The sliding friction coefficient, positive. */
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

    /** Knee flexion the stance sinks to, degrees, 0 to 110; 30 when absent. */
    crouch?: number;
  }

  /** What a glide stands on. */
  export type IGlideOn<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > =
    | IAutoMovieMotionHumanBaseGlideDeck
    | IAutoMovieMotionHumanBaseGlideRunner<Instant>
    | IAutoMovieMotionHumanBaseGlideEdge<Instant>;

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

    /** Ground points of the path after the entry, world metres, at least one. */
    path: readonly IAutoMovieVector3[];

    /** Metres per second at the glide's fastest, positive. */
    speed: number;

    /** The glide starts. */
    from: Instant;

    /** The glide ends. */
    to: Instant;

    /** Whether the body brakes to rest by `to`; false when absent. */
    stop?: boolean;

    /** Pushes that renew the speed, in time order; none when absent. */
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
    from: Instant;

    /** The pushing foot is back under the body. */
    to: Instant;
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
    /** The hands and feet that push, at least one, each on its surface. */
    holds: readonly IHold[];

    /** The limbs start to extend. */
    from: Instant;

    /** The last limb leaves. */
    at: Instant;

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
    /** The hands and feet that catch, at least one, each on its hold. */
    holds: readonly IHold[];

    /** The holds are met. */
    at: Instant;

    /** The body has stopped against the limbs. */
    to: Instant;
  }

  /**
   * A seated rider pumping a swing (`AutoMovieMotionHumanBase.pump`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IPump<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /** The swing's seat site; its prop publishes the `swing` cycle. */
    seat: IAutoMovieMotionFrameTargetSite;

    /** Each gripped chain or rope site; the hands are free when absent. */
    hands?: Partial<
      Record<AutoMovieHumanSide, IAutoMovieMotionFrameTargetSite>
    >;

    /** Trunk lean at each turning point, degrees, 0 to 45; 30 when absent. */
    lean?: number;

    /** The pumping starts. */
    from: Instant;

    /** The pumping stops. */
    to: Instant;
  }

  /** A swing from a bar, as `AutoMovieMotionHumanBase.measureSwing` takes it. */
  export interface IMeasureSwing {
    /** Each hand's grip on the bar, ring or trapeze, at least one. */
    holds: readonly IHold[];

    /**
     * The swing's greatest angle from hanging, degrees, above 0 to 180;
     * `giant` turns all the way round.
     */
    amplitude: number | "giant";
  }

  /** `measureSwing`'s result. */
  export type ISwingMeasure =
    | IAutoMovieMotionHumanBaseSwung
    | IAutoMovieMotionHumanMeasureFailure;

  /**
   * A swing from a bar, rings or a trapeze (`AutoMovieMotionHumanBase.swing`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ISwing<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant>, IMeasureSwing {
    /** The swing starts. */
    from: Instant;

    /** The swing ends. */
    to: Instant;

    /** Whether the hands let go at `to`; they hold on when absent. */
    release?: boolean;

    /** Body shapes passed through, such as a tap; straight when absent. */
    keys?: readonly ISupportKey<Instant>[];
  }

  /** A climb, as `AutoMovieMotionHumanBase.measureClimb` takes it. */
  export interface IMeasureClimb {
    /** The route. */
    route: IClimbRoute;

    /** The hands free to climb; both when absent. The other keeps its load. */
    hands?: readonly AutoMovieHumanSide[];
  }

  /** A climbing route. */
  export type IClimbRoute =
    | IAutoMovieMotionHumanBaseClimbLadder
    | IAutoMovieMotionHumanBaseClimbBranches
    | IAutoMovieMotionHumanBaseClimbHands
    | IAutoMovieMotionHumanBaseClimbRope;

  /** `measureClimb`'s result. */
  export type IClimbMeasure =
    | IAutoMovieMotionHumanBaseClimbed
    | IAutoMovieMotionHumanMeasureFailure;

  /**
   * A climb along a route (`AutoMovieMotionHumanBase.climb`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IClimb<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant>, IMeasureClimb {
    /** The first limb leaves. */
    from: Instant;

    /** The last limb has landed. */
    to: Instant;
  }

  /** A swim, as `AutoMovieMotionHumanBase.measureSwim` takes it. */
  export interface IMeasureSwim {
    /** The stroke. */
    stroke: IAutoMovieMotionHumanSwim.Kind;

    /**
     * Points the hips pass after the entry, world metres; a point under the
     * water is swum under it. In place when absent.
     */
    path?: readonly IAutoMovieVector3[];

    /** Whole cycles swum in place, at least 1; read only without a path. */
    cycles?: number;

    /** The water surface's world height, metres; the scene's when absent. */
    water?: number;
  }

  /** `measureSwim`'s result. */
  export type ISwimMeasure =
    | IAutoMovieMotionHumanBaseSwum
    | IAutoMovieMotionHumanMeasureFailure;

  /**
   * A swim (`AutoMovieMotionHumanBase.swim`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ISwim<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant>, IMeasureSwim {
    /** The first stroke starts. */
    from: Instant;

    /** The last stroke has ended. */
    to: Instant;
  }

  /** Where each foot lands, on any frame. */
  export interface IFootTargets {
    /** The left foot's landing. */
    left: IAutoMovieMotionFrameTarget;

    /** The right foot's landing. */
    right: IAutoMovieMotionFrameTarget;
  }
}
