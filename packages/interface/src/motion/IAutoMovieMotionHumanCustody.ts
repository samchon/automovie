import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanHandover } from "./IAutoMovieMotionHumanHandover";
import type { IAutoMovieMotionHumanMeeting } from "./IAutoMovieMotionHumanMeeting";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanReach } from "./IAutoMovieMotionHumanReach";

/**
 * Contracts of who holds a prop and where it goes (`AutoMovieMotionHumanCustody`):
 * the offset stored at a grip's closure, carried until a command sets the prop
 * down, wears it, mounts it, hands it on or regrips it (motion laws,
 * contacts.md "Held objects").
 */
export namespace IAutoMovieMotionHumanCustody {
  /** How a carried prop is turned: with the hand, or kept upright with its yaw free. */
  export type Orientation = "hand" | "upright";

  /** Where a prop goes when the hand leaves it. */
  export type Destination = IRest | IWear | IMount;

  /** Set down to rest on a surface or at a world pose. */
  export interface IRest {
    type: "rest";
    /** The frame the prop's resting pose is taken in. */
    on: IAutoMovieMotionFrameTarget;
  }

  /** Worn on a body (own or a partner's): a bone, or a body region whose bone the owner resolves. */
  export interface IWear {
    type: "wear";
    /** The site (a region) or link (a bone) it is worn on. */
    on: IAutoMovieMotionFrameTarget.ISite | IAutoMovieMotionFrameTarget.ILink;
    /**
     * The prop's frame in that frame; where the hand lays it when absent, with
     * the hand's attitude chosen from the destination's normal (`place.upward`).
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

  /** A slack tie from a placed prop to a frame (a bond, a leash), within a length. */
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
    /** What the placed prop may move freely (a hat round the crown); fixed when absent. */
    freedom?: IAutoMovieMotionContactFreedom;
    /** The instant the hand starts toward the destination. */
    from: Instant;
    /** The instant the prop bears there and custody passes. */
    at: Instant;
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
  export interface IKey<Instant extends string = IAutoMovieMotionHumanPhases.Instant> {
    /** The instant the prop holds this pose. */
    at: Instant;
    /** The prop's pose in the path's frame. */
    pose: IAutoMovieRigidTransform;
  }

  /** The second hand on a live site of the held prop. */
  export interface ISupport {
    /** The supporting hand. */
    side: AutoMovieHumanSide;
    /** The prop's site it holds. */
    site: string;
    /** What that hand may move freely on the site (a slide along a shaft). */
    freedom: IAutoMovieMotionContactFreedom;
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
    support?: ISupport;
    /** How the prop is turned between keys; `hand` when absent. */
    orientation?: Orientation;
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
    /** The prop's site the hand ends on. */
    target: IAutoMovieMotionFrameTarget.ISite;
    /**
     * `twist`: hand and prop turn together about the prop's axis; `shift`: the
     * prop moves in a still hand; `roll`: the prop rolls across the fingers.
     */
    move: "twist" | "shift" | "roll";
    /** The instant the regrip starts. */
    from: Instant;
    /** The instant the new grip has closed. */
    to: Instant;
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
}
