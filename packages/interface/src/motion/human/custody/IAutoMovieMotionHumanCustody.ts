import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieProjectile } from "../../../physics/IAutoMovieProjectile";
import type { IAutoMovieMotionContactFreedom } from "../../contact/IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionPropLaunchAimSpeed } from "../../entity/prop/IAutoMovieMotionPropLaunchAimSpeed";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetProportional } from "../../frame/IAutoMovieMotionFrameTargetProportional";
import type { IAutoMovieMotionFrameTargetSegment } from "../../frame/IAutoMovieMotionFrameTargetSegment";
import type {
  IAutoMovieMotionFrameTargetSite,
} from "../../frame/IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionHumanDefault } from "../authoring/IAutoMovieMotionHumanDefault";
import type { IAutoMovieMotionHumanReach } from "../reach/IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionHumanThrowObjectLever } from "../templates/activity/IAutoMovieMotionHumanThrowObjectLever";
import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanHandover } from "../templates/interaction/IAutoMovieMotionHumanHandover";
import type { IAutoMovieMotionHumanMeeting } from "../templates/interaction/IAutoMovieMotionHumanMeeting";
import type { IAutoMovieMotionHumanPutDownAperture } from "../templates/interaction/IAutoMovieMotionHumanPutDownAperture";
import type { IAutoMovieMotionHumanSelectiveSetDown } from "../templates/interaction/IAutoMovieMotionHumanSelectiveSetDown";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";
import type {
  IAutoMovieMotionHumanCustodyAimAngle,
} from "./IAutoMovieMotionHumanCustodyAimAngle";
import type {
  IAutoMovieMotionHumanCustodyAimAt,
} from "./IAutoMovieMotionHumanCustodyAimAt";
import type {
  IAutoMovieMotionHumanCustodyAimVelocity,
} from "./IAutoMovieMotionHumanCustodyAimVelocity";
import type { IAutoMovieMotionHumanCustodyDeflect } from "./IAutoMovieMotionHumanCustodyDeflect";
import type { IAutoMovieMotionHumanCustodyHand } from "./IAutoMovieMotionHumanCustodyHand";
import type {
  IAutoMovieMotionHumanCustodyMount,
} from "./IAutoMovieMotionHumanCustodyMount";
import type { IAutoMovieMotionHumanCustodyPushForce } from "./IAutoMovieMotionHumanCustodyPushForce";
import type { IAutoMovieMotionHumanCustodyPushWeight } from "./IAutoMovieMotionHumanCustodyPushWeight";
import type {
  IAutoMovieMotionHumanCustodyRebound,
} from "./IAutoMovieMotionHumanCustodyRebound";
import type {
  IAutoMovieMotionHumanCustodyRegripPass,
} from "./IAutoMovieMotionHumanCustodyRegripPass";
import type {
  IAutoMovieMotionHumanCustodyRegripRoll,
} from "./IAutoMovieMotionHumanCustodyRegripRoll";
import type {
  IAutoMovieMotionHumanCustodyRegripShift,
} from "./IAutoMovieMotionHumanCustodyRegripShift";
import type { IAutoMovieMotionHumanCustodyRegripStow } from "./IAutoMovieMotionHumanCustodyRegripStow";
import type {
  IAutoMovieMotionHumanCustodyRegripTwist,
} from "./IAutoMovieMotionHumanCustodyRegripTwist";
import type {
  IAutoMovieMotionHumanCustodyRest,
} from "./IAutoMovieMotionHumanCustodyRest";
import type {
  IAutoMovieMotionHumanCustodyWear,
} from "./IAutoMovieMotionHumanCustodyWear";

/**
 * Contracts of who holds a prop and where it goes
 * (`AutoMovieMotionHumanCustody`). A grip stores the prop's offset in the
 * hand when it closes. The hand carries it until a command sets the prop
 * down, wears it, mounts it, hands it on or regrips it.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export namespace IAutoMovieMotionHumanCustody {
  /**
   * Put a selected prop down while keeping a second prop in the same hand.
   */
  export type ISelectivePlacement = Pick<
    IAutoMovieMotionHumanSelectiveSetDown.IStage,
    "hand" | "selected" | "retained" | "table"
  >;

  /**
   * A held prop put through a receptacle's opening into its seat, the hand
   * carrying it the whole way: `IAutoMovieMotionHumanPutDownAperture` without
   * the receptacle's guide.
   */
  export interface IPutDownAperture extends Omit<
    IAutoMovieMotionHumanPutDownAperture,
    "onto"
  > {
    /** The receptacle and its ordered placement sites. */
    onto: Omit<IAutoMovieMotionHumanPutDownAperture.IOnto, "guide">;
  }

  /**
   * How a carried prop is turned: with the hand, or kept upright with its yaw
   * free.
   */
  export type Orientation = "hand" | "upright";

  /** Where a prop goes when the hand leaves it. */
  export type IDestination = IAutoMovieMotionHumanCustodyRest | IAutoMovieMotionHumanCustodyWear | IAutoMovieMotionHumanCustodyMount;

  /**
   * The length of a straight stretch into or out of a destination: metres, or
   * the distance along the approach from the destination to `from` with `metres`
   * beyond it, such as a ring lined up just past a fingertip.
   */
  export type Stretch = number | IAutoMovieMotionFrameTargetProportional.IDistance;

  /**
   * Limit the distance from the placed socket (`via`, or the prop origin
   * when omitted) to a second moving frame. The limit applies continuously
   * from first bearing at `time`, including any hold before release, until
   * the prop is taken off or the performance ends.
   *
   * This constrains two positions. It grants no second grip or attachment
   * and makes no claim about the orientation of the far end.
   */
  export interface IBond {
    /** The frame the tie runs to. */
    to: IAutoMovieMotionFrameTarget;
    /**
     * Maximum separation of the two positions in metres, inclusive.
     *
     * @minimum 0
     */
    length: number;
  }

  /**
   * A held prop carried through a window.
   *
   * @template Instant The instants the phases name.
   */
  export interface ICarry<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The prop. */
    prop: string;
    /**
     * The holding hands. The prop follows the first one's grip, and the others
     * keep their own grips on it.
     *
     * @minItems 1
     */
    sides: readonly AutoMovieHumanSide[];
    /** How the prop is turned; `hand` when absent. */
    orientation?: Orientation;
    /** The instant the carry begins. */
    start: Instant;
    /** The instant it ends. */
    end: Instant;
  }

  /**
   * A held prop set down, worn or mounted.
   *
   * @template Instant The instants the phases name.
   */
  export interface IPlace<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The prop. */
    prop: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** Where it goes. */
    target: IDestination;
    /** The prop's own socket laid on the destination; its origin when absent. */
    via?: string;
    /** A slack tie kept after the placement; none when absent. */
    bond?: IBond;
    /**
     * The prop's admitted rotation at placement. Use `preferred` to give the
     * arm a preferred attitude while requiring only the contact point.
     * Otherwise supply the geometric freedom, such as a hat's roll around the
     * crown. When absent, a wear target without an offset leaves the roll about
     * its normal free. Other targets use the preferred attitude.
     */
    freedom?: IAutoMovieMotionContactFreedom | "preferred";
    /**
     * Degrees the prop's site may stand from the destination's attitude as it
     * bears, 0 or more; the film's site attitude bound when absent.
     */
    attitude?: number;
    /**
     * The direction the prop arrives along, a unit vector in the destination's
     * frame; -Y (into the destination) when absent.
     */
    approach?: IAutoMovieVector3;
    /**
     * The straight last stretch along `approach`, metres, 0 or more. At 0 the
     * prop comes straight from its last stage to the destination.
     */
    setback: Stretch;
    /**
     * The straight first stretch back along `approach` after release, metres;
     * `setback` when absent.
     */
    retreat?: Stretch;
    /**
     * How the body helps when the destination lies beyond the arm, tried in
     * order (`lower`, `lean`, `turn`, `step`); the defaults' `reach.recourse`
     * when absent; an empty list refuses instead.
     */
    recourse?: readonly IAutoMovieMotionHumanDefault.Recourse[];
    /**
     * The instant a body the recourse moved is back as it entered; `to` when
     * absent.
     */
    upright?: Instant;
    /**
     * Subjects the placing arm keeps clear of on its way to and from the
     * destination. Use it to route a carrying arm around a partner or an
     * obstacle. The arm clears its own body when absent.
     */
    keep?: IAutoMovieMotionHumanReach.IKeep;
    /**
     * The other hand on a live site of the held prop while it travels, such as
     * a tray's far rim, with the freedom it keeps there. It closes at its
     * `from` and opens at its `to`. The placing hand alone when absent.
     */
    support?: ISupport<Instant>;
    /**
     * Goals of the held prop before its final approach, in clock order (a loop
     * presented before the chest, then raised above the crown); the hand goes
     * straight to the approach when absent. They join the final approach in one
     * trajectory.
     */
    stages?: readonly IAutoMovieMotionHumanReach.IStage<Instant>[];
    /**
     * The body region the prop passes around on its final approach (the head a
     * neck loop goes over). The prop's aperture, its widest declared opening,
     * must be at least the region's breadth across the approach.
     */
    through?: IAutoMovieMotionFrameTargetSite;
    /** The instant the hand starts toward the destination. */
    start: Instant;
    /** The instant the prop bears there. */
    time: Instant;
    /**
     * The instant the hand lets go and custody passes. From `time` until
     * then the hand keeps the prop seated relative to the destination, as
     * when holding a jacket open while the wearer threads the sleeves.
     * Omit to release at `time`.
     */
    holdEnd?: Instant;
    /** The instant the hand has opened and retracted. */
    end: Instant;
  }

  /**
   * A held prop handed to another performer at a shared meeting.
   *
   * @template Instant The instants the phases name.
   */
  export interface IGive<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The prop; none for a mimed pass. */
    prop?: string;
    /** The giving hand. */
    side: AutoMovieHumanSide;
    /** The shared meeting. */
    meeting: IAutoMovieMotionHumanMeeting.IShared;
    /** How the hand-over ends; `transfer` when absent. */
    outcome?: IAutoMovieMotionHumanHandover.Outcome;
    /** How the prop is turned while offered; `hand` when absent. */
    orientation?: Orientation;
    /** The instant the prop stands at the meeting; `contact` when absent. */
    time?: Instant;
    /**
     * The instant the hand lets go in a transfer, or takes the kept prop back
     * otherwise; `release` when absent.
     */
    release?: Instant;
    /**
     * Stages after the hand-over. The hand goes back to where it was as the
     * action was entered, by the action's end, when absent.
     */
    stages?: readonly IAutoMovieMotionHumanReach.IStage<Instant>[];
  }

  /**
   * A prop taken at a shared meeting.
   *
   * @template Instant The instants the phases name.
   */
  export interface IReceive<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The prop; none for a mimed pass. */
    prop?: string;
    /** The free site the receiver grips. */
    site?: string;
    /** The receiving hand. */
    side: AutoMovieHumanSide;
    /** The shared meeting. */
    meeting: IAutoMovieMotionHumanMeeting.IShared;
    /** How the hand-over ends; `transfer` when absent. */
    outcome?: IAutoMovieMotionHumanHandover.Outcome;
    /**
     * The instant the hand has closed on the prop in a transfer, or stopped short
     * of it, toward its own shoulder, in a withdrawal; `contact` when absent.
     */
    time?: Instant;
    /** The instant the hand leaves the meeting; `release` when absent. */
    release?: Instant;
    /**
     * Stages after the take (brought to the carrying posture). The hand goes back
     * to where it was as the action was entered, by the action's end, when absent.
     */
    stages?: readonly IAutoMovieMotionHumanReach.IStage<Instant>[];
  }

  /** One key of a held prop's authored path. */
  export interface IKey<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The instant the prop holds this pose. */
    time: Instant;
    /**
     * The prop's pose in the path's frame, or the place it has there, stated from
     * other frames. A place stated from the moved prop itself reads that prop as
     * the action is entered, such as its own height kept through a slide.
     */
    pose: IAutoMovieRigidTransform | IAutoMovieMotionFrameTarget;
    /**
     * What the prop rests against here, such as a bar on the chest. The pose moves
     * along the surface's normal until the prop touches it. The pose stands as
     * stated when absent.
     */
    against?: IKeyContact;
  }

  /** A held prop's site resting against a surface. */
  export interface IKeyContact {
    /** The prop's site whose material touches. */
    site: string;
    /** The touched surface, +Y out of it. */
    target: IAutoMovieMotionFrameTarget;
  }

  /**
   * The second hand on a live site of the held prop, over the whole path or a
   * window of it (a hand that joins a mug's other grip and leaves again).
   *
   * @template Instant The instants the phases name.
   */
  export interface ISupport<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The supporting hand. */
    side: AutoMovieHumanSide;
    /** The prop's site it holds. */
    site: string;
    /** What that hand may move freely on the site (a slide along a shaft). */
    freedom: IAutoMovieMotionContactFreedom;
    /** The instant its grip closes; the path's first key when absent. */
    start?: Instant;
    /** The instant it lets go; it holds past the action when absent. */
    end?: Instant;
  }

  /**
   * A held prop moved along an authored path of poses.
   *
   * @template Instant The instants the phases name.
   */
  export interface IMove<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The prop. */
    prop: string;
    /** The poses, in clock order, minimum-jerk between them. */
    path: readonly IKey<Instant>[];
    /** The frame the poses are in. */
    frame: IAutoMovieMotionFrameTarget;
    /** The hand that holds rigidly. */
    lead: AutoMovieHumanSide;
    /** The other hand on the prop; none when absent. */
    support?: ISupport<Instant>;
    /** How the prop is turned between keys; `hand` when absent. */
    orientation?: Orientation;
    /**
     * The prop's site it may turn about, along the site's +X, as a bar that looks
     * the same however it rolls. One turn holds over the whole path. The poses fix
     * every turn when absent.
     */
    turnsAbout?: string;
    /**
     * How the body helps when a key lies beyond the arm, tried in order
     * (`lower`, `lean`, `turn`, `step`); the defaults' `reach.recourse`
     * when absent; an empty list refuses instead.
     */
    recourse?: readonly IAutoMovieMotionHumanDefault.Recourse[];
    /**
     * The instant a body the recourse moved is back as it entered; the last
     * key's when absent.
     */
    upright?: Instant;
  }

  /**
   * A held prop moved within one hand to another grip.
   *
   * @template Instant The instants the phases name.
   */
  export interface IRegrip<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The prop. */
    prop: string;
    /** The hand. */
    side: AutoMovieHumanSide;
    /** How the prop moves in or with the hand. */
    move: IRegripMove;
    /** The instant the move starts. */
    start: Instant;
    /** The instant it ends, the new grip closed. */
    end: Instant;
  }

  /** How a held prop moves in or with its hand. */
  export type IRegripMove =
    | IAutoMovieMotionHumanCustodyRegripTwist
    | IAutoMovieMotionHumanCustodyRegripShift
    | IAutoMovieMotionHumanCustodyRegripRoll
    | IAutoMovieMotionHumanCustodyRegripStow
    | IAutoMovieMotionHumanCustodyRegripPass;

  /**
   * Where a launched prop goes: a target at a time, angle or speed, a stated
   * release velocity, or back into the releasing hand.
   *
   * @template Instant The instants the phases name.
   */
  export type IAim<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > =
    | IAutoMovieMotionHumanCustodyAimAt
    | IAutoMovieMotionHumanCustodyAimAngle
    | IAutoMovieMotionPropLaunchAimSpeed
    | IAutoMovieMotionHumanCustodyAimVelocity
    | IAutoMovieMotionHumanCustodyRebound<Instant>;

  /**
   * A held prop wielded as a tool: the working point the act aims and the line
   * it works along.
   */
  export interface ITool {
    /** The prop. */
    prop: string;
    /**
     * The holding hand; the hand that holds the prop as the action enters when
     * absent.
     */
    side?: AutoMovieHumanSide;
    /** The prop's site at the working point (a hammer's face, a pen's tip). */
    tip: string;
    /**
     * The prop's site at the other end of the working line (its grip); none
     * when absent.
     */
    from?: string;
    /** The prop's site along its cutting edge, for a blade; none when absent. */
    edge?: string;
  }

  /**
   * A held prop launched into flight: a pass, a shot, a throw, a bowl, a
   * dribble's push.
   *
   * @template Instant The instants the phases name.
   */
  export interface ILaunch<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /**
     * The prop. When absent, an `inherit` aim releases what the hands hold as the
     * action is entered, and any other aim mimes the swing.
     */
    prop?: string;
    /**
     * Read the releasing hands as the action is entered. With `prop`, only the
     * hands of `sides` that hold it release it. Without `prop`, each hand
     * releases what it holds with the authored aim, and one that holds nothing
     * mimes the swing.
     */
    holding?: true;
    /**
     * The point of another prop it leaves from, which the releasing hands hold
     * and keep holding (a sling's pouch, an atlatl's spur, a muzzle); the hands
     * themselves when absent.
     */
    from?: { prop: string; point: string };
    /** How the prop turns in flight; its attitude at the release when absent. */
    attitude?:
      | IAutoMovieProjectile.IAttitude
      | IAutoMovieMotionHumanThrowObjectLever.ITurns;
    /** The releasing hands. */
    sides: readonly AutoMovieHumanSide[];
    /**
     * The instant the releasing hands took the prop within the act, by an
     * earlier launch's rebound (a dribble's next push), before `at`. They hold
     * it as the action enters when absent.
     */
    start?: Instant;
    /** The release instant: custody ends and the flight begins. */
    time: Instant;
    /** The authored flight, or the velocity and spin of the displayed grip. */
    aim: IAim<Instant> | { type: "inherit" };
    /**
     * The rigid grip's prepared pose has no live frame dependency. The placed
     * performance can then attach the prop directly to the displayed hand when
     * the grip spans one eligible action.
     */
    followDisplayedHand?: true;
    /**
     * The arm's swing through the release. The releasing hands meet the aim's
     * velocity at `time`. Other parts bring the hands there when absent.
     */
    swing?: ISwing<Instant>;
  }

  /**
   * The arm's movement before and after a release.
   *
   * @template Instant The instants the phases name.
   */
  export interface ISwing<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The wind-up starts. */
    start: Instant;
    /** The wind-up is fullest. */
    back?: Instant;
    /** The arm's stages into the release, which state the style of the throw. */
    stages?: readonly IAutoMovieMotionHumanReach.IStage<Instant>[];
    /** Where the prop leaves the hand. */
    point?: IAutoMovieMotionFrameTarget;
    /** What stands at `point` at the release; the prop when absent. */
    landmark?: "prop" | "wrist";
    /**
     * How far the hand goes on along the release's velocity past the release;
     * as far as its slowing takes it when absent.
     */
    follow?: IAutoMovieMotionFrameTargetProportional.IDistance;
    /** The follow-through has ended. */
    end: Instant;
  }

  /**
   * A prop loosed from a launcher: an arrow from a drawn string along its own
   * line, or a bullet out of a muzzle. It also keeps the launcher's velocity.
   *
   * @template Instant The instants the phases name.
   */
  export type ILoose<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > = ILooseProps<Instant> & {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
  };

  /** Release inputs before binding the act's phases. */
  export type ILooseProps<Instant extends string> = {
    /** The loosed prop. */
    prop: string;
    /** The loosing instant. */
    time: Instant;
    /**
     * Metres per second along the line.
     *
     * @minimum 0
     */
    speed: number;
  } & (
    | {
        /** The hand that opens, if any. */
        side?: AutoMovieHumanSide;
        /** What the prop leaves along. */
        line: ILooseLine;
      }
    | {
        /** The hand that opens on the launcher. */
        side: AutoMovieHumanSide;
        /** The line runs between two points on the loosed prop. */
        line?: never;
        /** The point the line starts at. */
        from: string;
        /** The point the line runs toward. */
        to: string;
      }
  );

  /** The line a loosed prop leaves along. */
  export type ILooseLine =
    | {
        /** The loosed prop's own line. */
        type: "own";
        /** Its point the line runs from (the nock). */
        from: string;
        /** Its point the line runs to (the tip). */
        to: string;
      }
    | {
        /** The mouth of the launcher, left along the mouth's +Y. */
        type: "mouth";
        /** The launcher's subject. */
        prop: string;
        /** The launcher's site (the muzzle). */
        site: string;
      };

  /** `cradle`'s inputs. */
  export interface ICradle<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The body is cradled. */
    time: Instant;

    /** The carried body's subject. */
    prop: string;

    /** The arm whose elbow crook holds it. */
    crook: AutoMovieHumanSide;

    /** A rocking sway; none when absent. */
    sway?: ISway;
  }

  /** A rocking sway (`cradle`). */
  export interface ISway {
    /**
     * Metres side to side, positive.
     *
     * @exclusiveMinimum 0
     */
    amplitude: number;

    /**
     * Seconds per sway, positive.
     *
     * @exclusiveMinimum 0
     */
    period: number;
  }

  /**
   * `bend`'s inputs: a held, hinged pole whose tip stays planted while the body
   * moves the top hand. Tip and grip decide the pole's shape: its hinges fold by
   * the least that closes the distance between the two, and the hand turns with
   * the end it holds.
   */
  export interface IBend<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The pole's subject. It declares the hinges that bend. */
    prop: string;

    /** Where the tip is planted. */
    plant: IAutoMovieMotionFrameTarget;

    /** The top hand. */
    side: AutoMovieHumanSide;

    /** The tip is planted and the bend begins. */
    start: Instant;

    /** The bend ends. */
    end: Instant;
  }

  /**
   * Bind the struck prop to one landing of the same action occurrence,
   * at the same instant and with the same effector and carrying hand.
   * A landing can launch only one prop.
   */
  export interface IStrike<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The struck prop's subject. */
    prop: string;

    /** The striking effector. */
    effector: StrikeEffector;

    /** The carrying hand when a held effector is named. */
    hand?: AutoMovieHumanSide;

    /** The instant of impact. */
    time: Instant;

    /** Aimed flight, a stated velocity, or a deflection off the effector. */
    aim: IStrikeAim;

    /**
     * Require the single sphere collider to meet the displayed effector.
     * Without this geometric witness the landing must name a site on the
     * struck prop. A target on another subject cannot witness the impact.
     */
    contact?: "sphere";
  }

  /** A standard effector or a specified face of the performer's rig link. */
  export type StrikeEffector = IAutoMovieMotionHumanEffector | (
    Omit<IAutoMovieMotionFrameTargetSegment, "entity" | "face"> &
    Required<Pick<IAutoMovieMotionFrameTargetSegment, "face">>
  );

  /** Where a struck prop goes: a stated flight, or off the effector. */
  export type IStrikeAim =
    | IAutoMovieMotionHumanCustodyAimAt
    | IAutoMovieMotionHumanCustodyAimAngle
    | IAutoMovieMotionHumanCustodyAimVelocity
    | IAutoMovieMotionHumanCustodyDeflect;

  /**
   * A prop that changes its holder at one instant, without moving a body.
   *
   * @template Instant The instants the phases name.
   */
  export interface ITransfer<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The prop. */
    prop: string;

    /** Who or what holds it from `time`. */
    to: IAutoMovieMotionHumanCustodyHand | IAutoMovieMotionHumanCustodyMount;

    /** The instant the new holder has it and the old one no longer does. */
    time: Instant;
  }

  /**
   * One prop held by several hands while it moves on its own path (`share`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IShare<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The prop's subject. */
    prop: string;

    /**
     * Every hand on the prop, of every performer; each performer's act gives
     * the same list. At least one holds at every second of the path.
     */
    holders: readonly IHolder<Instant>[];

    /**
     * Reach from the entered wrists to two free grips on one stationary prop.
     * Both hands of this performer close at the first path key after time
     * zero and retain the prop. The first world pose must match its placement.
     * Omit when another command supplies the approach or the grips enter held.
     */
    approach?: "together";

    /**
     * The prop's poses in `frame`, in clock order, at least one.
     *
     * @minItems 1
     */
    path: readonly IKey<Instant>[];

    /**
     * The frame the poses are in: the world, one holder's root, or a point
     * between two holders' roots for a carry.
     */
    frame: IAutoMovieMotionFrameTarget;

    /** How the prop is turned between keys; `hand` when absent. */
    orientation?: Orientation;

    /** How the body helps beyond the arm, as `IMove.recourse`. */
    recourse?: readonly IAutoMovieMotionHumanDefault.Recourse[];
  }

  /**
   * One hand of a shared hold and the window it holds over.
   *
   * @template Instant The instants the phases name.
   */
  export interface IHolder<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The performer; the acting performer when absent. */
    subject?: string;

    /** The hand. */
    side: AutoMovieHumanSide;

    /** The prop's site it grips. */
    site: string;

    /**
     * Signed offset in metres along the site's declared longitudinal axis,
     * matching `IAutoMovieMotionFrameTargetSite.along`, allowing two holders
     * to grip the same bar site at distinct positions.
     */
    readonly along?: number;

    /** What the hand may move on the site; the site's own when absent. */
    freedom?: IAutoMovieMotionContactFreedom;

    /** The grip closes; it holds as the act enters when absent. */
    start?: Instant;

    /** The grip opens; it holds past the act when absent. */
    end?: Instant;
  }

  /** A carrier, the hands on it and what resists it. */
  export interface IMeasurePush {
    /** The carrier's subject: a pram, trolley, sled, bed or wheelbarrow. */
    carrier: string;

    /** The hands on its handles, one or two. */
    handles: readonly IHandle[];

    /** `push` forward, `pull` while facing the load, or `drag` behind the heading. */
    direction: "push" | "pull" | "drag";

    /** What resists the travel. */
    resistance: IPushResistance;
  }

  /**
   * A carrier pushed or pulled by its handles (`push`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IPush<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IMeasurePush {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The carrier's poses in `frame`. When absent it keeps its entry offset
     * from the performer's root, its wheels steering along the travel.
     */
    path?: readonly IKey<Instant>[];

    /** The path's frame; the world when absent. */
    frame?: IAutoMovieMotionFrameTarget;

    /**
     * How the hands meet the handles: closed around them, or open palms bearing
     * on the faces the force acts against. `grip` when absent.
     */
    contact?: "grip" | "palm";

    /**
     * The trunk starts leaning into the haul and the hands leave where they
     * stand for the handles, at or before `start`: the lean reaches its full
     * weight at `start`, where the hands close on the handles of the leaned
     * trunk, so a handle past the upright arm's reach (a sled's low poles) is
     * reached. Absent, the hands are on the handles as the act enters and the
     * lean opens at `start`.
     */
    set?: Instant;

    /** The hands are on the handles and the carrier starts. */
    start: Instant;

    /** The carrier stops. */
    end: Instant;

    /** The hands let go, at or after `to`; they hold past the act when absent. */
    release?: Instant;
  }

  /** A hand on a carrier's handle. */
  export interface IHandle {
    /** The hand. */
    side: AutoMovieHumanSide;

    /** The carrier's handle site. */
    site: string;
  }

  /** What resists a pushed carrier. */
  export type IPushResistance =
    | IAutoMovieMotionHumanCustodyPushForce
    | IAutoMovieMotionHumanCustodyPushWeight;

  /** A juggling pattern. */
  export interface IJugglePattern {
    /**
     * The pattern in vanilla siteswap, such as `3` (a three-prop cascade),
     * `51` (a shower) or `441`. The hands throw in turn, one throw per digit,
     * each digit counting the beats until that prop is thrown again. The mean
     * digit is the count of props.
     */
    pattern: string;

    /**
     * The highest throw's rise above the hands, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    height: number;

    /**
     * The share of the two beats between a hand's throws in which it holds the
     * next prop, in (0, 1), or of the single beat of a digit 1. With `height`
     * it decides the time between two throws.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    dwell: number;

    /**
     * How many throws, a whole number of at least 1.
     *
     * @minimum 1
     * @multipleOf 1
     */
    throws: number;

    /** The throws, counted from 1, whose prop is not caught; none when absent. */
    drops?: readonly number[];
  }

  /**
   * Props juggled by both hands (`juggle`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IJuggle<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IJugglePattern {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The props in first-release order, as many as the pattern keeps.
     * Stage each in the hand that first throws it.
     */
    props: readonly string[];

    /** The hand that throws first; `right` when absent. */
    lead?: AutoMovieHumanSide;

    /** The first throw starts. */
    start: Instant;
  }
}
