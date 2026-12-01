import type { AutoMovieGripKind } from "../model/AutoMovieGripKind";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanHandover } from "./IAutoMovieMotionHumanHandover";
import type { IAutoMovieMotionHumanMeeting } from "./IAutoMovieMotionHumanMeeting";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanReach } from "./IAutoMovieMotionHumanReach";

/**
 * Contracts of who holds a prop and where it goes
 * (`AutoMovieMotionHumanCustody`): the offset stored at a grip's closure,
 * carried until a command sets the prop down, wears it, mounts it, hands it on
 * or regrips it (motion laws, contacts.md "Held objects").
 */
export namespace IAutoMovieMotionHumanCustody {
  /**
   * How a carried prop is turned: with the hand, or kept upright with its yaw
   * free.
   */
  export type Orientation = "hand" | "upright";

  /** Where a prop goes when the hand leaves it. */
  export type Destination = IRest | IWear | IMount;

  /** Set down to rest on a surface or at a world pose. */
  export interface IRest {
    type: "rest";
    /** The frame the prop's resting pose is taken in. */
    on: IAutoMovieMotionFrameTarget;
  }

  /**
   * Worn on a body (own or a partner's): a bone, or a body region whose bone
   * the owner resolves.
   */
  export interface IWear {
    type: "wear";
    /**
     * The site (a region), link (a bone) or point along a link (a ring a third
     * of the way along a finger's proximal phalanx) it is worn on; a segment is
     * worn on its link's bone.
     */
    on:
      | IAutoMovieMotionFrameTarget.ISite
      | IAutoMovieMotionFrameTarget.ILink
      | IAutoMovieMotionFrameTarget.ISegment;
    /**
     * Metres and rotation in the wear frame. With `IPlace.via`, the named
     * socket takes this pose. Otherwise the prop's origin takes it. Omit to lay
     * the prop against the wear site's outward normal.
     */
    offset?: IAutoMovieRigidTransform;
  }

  /** Mounted on another prop's socket, riding that prop's joints. */
  export interface IMount {
    type: "mount";
    /** The entity owning the socket. */
    entity: string;
    /** The socket's site id. */
    site: string;
  }

  /**
   * A slack tie from a placed prop to a frame (a bond, a leash), within a
   * length.
   */
  export interface IBond {
    /** The frame the tie runs to. */
    to: IAutoMovieMotionFrameTarget;
    /** The tie's length, metres. */
    length: number;
  }

  /** A prop's holder at a second. */
  export interface ICustody {
    /** The performer holding it. */
    subject: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The prop's frame in the hand's frame, stored at closure. */
    offset: IAutoMovieRigidTransform;
    /** The second the hold began, since the action's start. */
    since: number;
  }

  /** Whose custody to read. */
  export interface IHeld {
    /** The prop. */
    prop: string;
    /** The second, since the action's start. */
    seconds: number;
  }

  /** A prop's mass, read from its entity bodies. */
  export interface IMass {
    /** The prop. */
    prop: string;
    /** The mass when the prop declares none, kilograms; 0.09 kg when absent. */
    fallback?: number;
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
    /** The holding hands. */
    sides: readonly AutoMovieHumanSide[];
    /** How the prop is turned; `hand` when absent. */
    orientation?: Orientation;
    /** The instant the carry begins. */
    from: Instant;
    /** The instant it ends. */
    to: Instant;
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
    target: Destination;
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
     * The direction the prop arrives along, a unit vector in the destination's
     * frame; -Y (into the destination) when absent.
     */
    approach?: IAutoMovieVector3;
    /**
     * The straight last stretch along `approach`, metres; the defaults'
     * `place.setback` when absent.
     */
    setback?: number;
    /**
     * The straight first stretch back along `approach` after release, metres;
     * `setback` when absent.
     */
    retreat?: number;
    /**
     * How the body helps when the destination lies beyond the arm, tried in
     * order (`lower`, `lean`, `turn`, `step`); the defaults' `reach.recourse`
     * when absent; an empty list refuses instead.
     */
    recourse?: readonly IAutoMovieMotionHumanReach.Recourse[];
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
     * The other hand on a live site of the held prop while it travels (a neck
     * loop's other handle, a tray's far rim), with the freedom it keeps there,
     * closing at its `from` and opening at its `to`; the placing hand alone
     * when absent.
     */
    support?: ISupport<Instant>;
    /**
     * Goals of the held prop before its final approach, in clock order (a loop
     * presented before the chest, then raised above the crown); the hand goes
     * straight to the approach when absent. They join the final approach in one
     * trajectory.
     */
    stages?: readonly IAutoMovieMotionHumanReach.Stage<Instant>[];
    /**
     * The body region the prop passes around on its final approach (the head a
     * neck loop goes over). The prop's aperture, its widest declared opening,
     * must be at least the region's breadth across the approach.
     */
    through?: IAutoMovieMotionFrameTarget.ISite;
    /** The instant the hand starts toward the destination. */
    from: Instant;
    /** The instant the prop bears there. */
    at: Instant;
    /**
     * The instant the hand lets go and custody passes, after holding the prop
     * still at the destination from `at` (a jacket held open while the wearer
     * threads the sleeves); `at` when absent.
     */
    until?: Instant;
    /** The instant the hand has opened and retracted. */
    to: Instant;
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
    /** Stages after the hand-over (a withdrawn prop brought back). */
    stages?: readonly IAutoMovieMotionHumanReach.Stage<Instant>[];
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
    /** Stages after the take (brought to the carrying posture). */
    stages?: readonly IAutoMovieMotionHumanReach.Stage<Instant>[];
  }

  /** One key of a held prop's authored path. */
  export interface IKey<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The instant the prop holds this pose. */
    at: Instant;
    /** The prop's pose in the path's frame. */
    pose: IAutoMovieRigidTransform;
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
    from?: Instant;
    /** The instant it lets go; it holds past the action when absent. */
    to?: Instant;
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
     * How the body helps when a key lies beyond the arm, tried in order
     * (`lower`, `lean`, `turn`, `step`); the defaults' `reach.recourse`
     * when absent; an empty list refuses instead.
     */
    recourse?: readonly IAutoMovieMotionHumanReach.Recourse[];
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
    move: RegripMove;
    /** The instant the move starts. */
    from: Instant;
    /** The instant it ends, the new grip closed. */
    to: Instant;
  }

  /** How a held prop moves in or with its hand. */
  export type RegripMove =
    | IRegripTwist
    | IRegripShift
    | IRegripRoll
    | IRegripPass;

  /**
   * The prop passed from the giving hand (`IRegrip.side`) to the performer's
   * other hand (a fork passed to the right hand at the American switch); for a
   * pass to another performer, use `give` and `receive`.
   */
  export interface IRegripPass {
    /** The variant. */
    type: "pass";
    /**
     * The prop's site the receiving hand grips; not the site the giving hand
     * holds.
     */
    site: IAutoMovieMotionFrameTarget.ISite;
    /**
     * The turn about that site's +X during the pass, degrees, right-handed (a
     * fork turned tines up); none when absent.
     */
    turn?: number;
  }

  /**
   * The hand and the prop turned together about one of the prop's axes (a key
   * turned in a lock, a cap unscrewed).
   */
  export interface IRegripTwist {
    /** The variant. */
    type: "twist";
    /** The prop's site whose +X is the axis; its translation lies on the axis. */
    axis: string;
    /**
     * The turn about the axis, degrees, right-handed about its +X (positive
     * counter-clockwise seen from +X looking back at the origin).
     */
    angle: number;
  }

  /**
   * The prop moved in a still hand to the grip another of its sites takes (a
   * pen turned into a writing grip).
   */
  export interface IRegripShift {
    /** The variant. */
    type: "shift";
    /** The prop's site the hand ends on. */
    site: IAutoMovieMotionFrameTarget.ISite;
  }

  /**
   * The prop rolled across the fingers without slipping (a coin walked across
   * the hand).
   */
  export interface IRegripRoll {
    /** The variant. */
    type: "roll";
    /** The prop's round site it rolls on, which states its radius. */
    site: IAutoMovieMotionFrameTarget.ISite;
  }

  /**
   * Where a launched prop goes: a target reached after a flight time, a target
   * reached at a release angle, a stated release velocity, or a bounce back
   * into the releasing hand.
   *
   * @template Instant The instants the phases name.
   */
  export type Aim<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > = IAimAt | IAimAngle | IAimVelocity | IRebound<Instant>;

  /**
   * A target the prop reaches a flight time after release (a pass led to a
   * runner).
   */
  export interface IAimAt {
    /** The variant. */
    type: "target";
    /** The target, read at the arrival second, so a moving receiver is led. */
    target: IAutoMovieMotionFrameTarget;
    /** The flight time from release to arrival, seconds, more than 0. */
    seconds: number;
    /**
     * How far the arrival may miss the target, metres (a receiver's catching
     * radius); the defaults' `contact.touch` when absent. The arrival scatters
     * within it by the thrower's skill.
     */
    tolerance?: number;
  }

  /**
   * A target the prop reaches when released at an angle above the horizontal (a
   * shot given by its release angle); the release speed follows.
   */
  export interface IAimAngle {
    /** The variant. */
    type: "angle";
    /** The target, read at the release second. */
    target: IAutoMovieMotionFrameTarget;
    /** The release angle above the horizontal, degrees, in (-90, 90). */
    elevation: number;
    /**
     * How far the arrival may miss the target, metres (a hoop's clearance); the
     * defaults' `contact.touch` when absent. The arrival scatters within it by
     * the shooter's skill.
     */
    tolerance?: number;
  }

  /** A stated release velocity. */
  export interface IAimVelocity {
    /** The variant. */
    type: "velocity";
    /** The velocity at release, world metres per second. */
    velocity: IAutoMovieVector3;
  }

  /**
   * A push that bounces the prop once on a surface back into the releasing hand
   * (a dribble).
   *
   * @template Instant The instants the phases name.
   */
  export interface IRebound<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The variant. */
    type: "rebound";
    /** The instant the releasing hand takes the prop back, after the release. */
    at: Instant;
    /** The surface it bounces on; the floor under the release point when absent. */
    surface?: IAutoMovieMotionFrameTarget;
  }

  /**
   * A held prop wielded as a tool: the working point the act aims and the line
   * it works along, as later actions and the audit read them.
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
    /** The prop. */
    prop: string;
    /** The releasing hands. */
    sides: readonly AutoMovieHumanSide[];
    /**
     * The instant the releasing hands took the prop within the act, by an
     * earlier launch's rebound (a dribble's next push), before `at`. They hold
     * it as the action enters when absent.
     */
    from?: Instant;
    /** The release instant: custody ends and the flight begins. */
    at: Instant;
    /** Where the prop goes. */
    aim: Aim<Instant>;
  }

  /**
   * A prop loosed from a launcher the hand holds back (an arrow on a drawn
   * string): it leaves along its own line at the launcher's speed.
   *
   * @template Instant The instants the phases name.
   */
  export interface ILoose<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The loosed prop. */
    prop: string;
    /** The hand that opens on the launcher. */
    side: AutoMovieHumanSide;
    /** The loosing instant. */
    at: Instant;
    /** The prop's point its line leaves from (the nock). */
    from: string;
    /** The prop's point its line runs to (the tip). */
    to: string;
    /** Metres per second along the line, not negative. */
    speed: number;
  }

  /** What a set-down asks of the grip taken earlier. */
  export interface IDemands {
    /** The prop. */
    prop: string;
    /** The hand. */
    side: AutoMovieHumanSide;
    /** Where the prop will go. */
    target: Destination;
    /** The prop's own socket laid on the destination; its origin when absent. */
    via?: string;
  }
  /** `cradle`'s inputs. */
  export interface ICradle<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The body is cradled. */
    at: Instant;

    /** The carried body's subject. */
    prop: string;

    /** The arm whose elbow crook holds it. */
    crook: AutoMovieHumanSide;

    /** A rocking sway; none when absent. */
    sway?: ISway;
  }

  /** A rocking sway (`cradle`). */
  export interface ISway {
    /** Metres side to side, positive. */
    amplitude: number;

    /** Seconds per sway, positive. */
    period: number;
  }

  /** `strike`'s inputs. */
  export interface IStrike<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The struck prop's subject. */
    prop: string;

    /** The striking effector. */
    effector: IAutoMovieMotionHumanEffector;

    /** The instant of impact. */
    at: Instant;

    /** Where the prop goes: an aim as `launch`'s, or a rebound. */
    aim: Aim<Instant> | IStrikeRebound;
  }

  /** A struck prop that rebounds off the effector (`strike`). */
  export interface IStrikeRebound {
    /** The variant's tag. */
    type: "rebound";

    /** The share of the normal speed kept; the prop's own when absent. */
    restitution?: number;
  }

  /** `bend`'s inputs. */
  export interface IBendPole<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The pole's subject. */
    prop: string;

    /** Where the tip is planted. */
    plant: IAutoMovieMotionFrameTarget;

    /** The top hand. */
    side: AutoMovieHumanSide;

    /** The bend starts. */
    from: Instant;

    /** The bend ends. */
    to: Instant;
  }

  /** `seize`'s inputs. */
  export interface ISeize<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The prop's subject. */
    prop: string;

    /** The partner holding it. */
    from: string;

    /** The taking hand. */
    hand: AutoMovieHumanSide;

    /** The grip kind; the prop's own when absent. */
    grip?: AutoMovieGripKind;

    /** The grip closes and the holder's hand opens. */
    at: Instant;
  }

  /** `cede`'s inputs. */
  export interface ICede<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The prop's subject. */
    prop: string;

    /** The partner taking it. */
    to: string;

    /** The hand opens. */
    at: Instant;
  }

  /** `depth`'s inputs. */
  export interface IDepth {
    /** The prop's subject. */
    prop: string;

    /** The site measured from. */
    site: string;
  }

}
