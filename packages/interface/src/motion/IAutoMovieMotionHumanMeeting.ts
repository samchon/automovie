import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanBody } from "./IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionFrameTargetSite } from "./IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionFrameTargetWorld } from "./IAutoMovieMotionFrameTargetWorld";
import type { IAutoMovieMotionHumanArmWrestle } from "./IAutoMovieMotionHumanArmWrestle";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanMeetingKindHand } from "./IAutoMovieMotionHumanMeetingKindHand";
import type { IAutoMovieMotionHumanMeetingKindSite } from "./IAutoMovieMotionHumanMeetingKindSite";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionMeeting } from "./IAutoMovieMotionMeeting";
import type { IAutoMovieResolvedBones } from "../pose/IAutoMovieResolvedBones";

/**
 * The props and records of `AutoMovieMotionHumanMeeting`: what performers of a
 * meeting read in common.
 */
export namespace IAutoMovieMotionHumanMeeting {
  /** One role of a shared meeting: who plays it, with which hand. */
  export interface IShareRole {
    /** The role's name. */
    name: string;
    /** The performer. */
    subject: string;
    /** The hand that makes the contact. */
    side: AutoMovieHumanSide;
  }

  /** A meeting to share between its roles (`AutoMovieMotionHumanMeeting.share`). */
  export type IShare = IShareOrdinary | IShareArmWrestle;

  /** A meeting whose contacts use the kind's placement rule. */
  export interface IShareOrdinary extends IShareTiming {
    /** The entry in `AutoMovieMotionHumanMeeting.KINDS`. */
    kind: Exclude<Kind, "armWrestle">;
    /** The prop the meeting passes or touches, when applicable. */
    prop?: string;
  }

  /** A fixed clasp on two seated entries with separately authored elbow seats. */
  export interface IShareArmWrestle extends IShareTiming {
    /** The fixed tabletop contact. */
    kind: "armWrestle";
    /**
     * The finite receiving faces, by role. Each face's origin is the point
     * where that role's displayed elbow already rests at its seated entry.
     * Both props must stay at rest through the contact.
     */
    elbows: Readonly<
      Record<"first" | "second", IAutoMovieMotionHumanArmWrestle.IParamsPad>
    >;
    /**
     * The common palm surface frame. Its +Y points out of the first role's
     * palm, its +Z runs along both roles' fingers, and the second role's
     * palm faces the opposite way.
     */
    clasp: IAutoMovieMotionFrameTargetWorld;
  }

  /** Roles and scheduling shared by meetings. */
  export interface IShareTiming {
    /**
     * Its roles, each a role the kind's entry declares; every role's law gives
     * the same list.
     */
    roles: readonly IShareRole[];
    /**
     * The film second the contact falls at, given; computed from the roles'
     * reaches when absent.
     */
    time?: number;
    /**
     * Seconds the contact is held or lasts before the hands part, given; the
     * entry's dwell read at the roles' skills when absent.
     */
    hold?: number;
  }

  /** One shared contact for every role of a meeting. */
  export interface IShared {
    /** The meeting record. */
    meeting: IAutoMovieMotionMeeting;
    /**
     * Each role's contact frame, world, by role name. It sits at the contact
     * point facing the meeting's heading, its +Y on the outward normal of that
     * role's contacting surface. For a fitted clasp its +Z follows the fingers.
     */
    frames: Readonly<Record<string, IAutoMovieRigidTransform>>;
    /** The contact's second, since the action's start. */
    time: number;
    /**
     * Each hand role's turn of its palm about the contact's normal, degrees,
     * by role name. A solid handshake fits the turns together against both
     * forearms, from the fingers level toward the partner. The fitted frames
     * include these turns. Absent when the meeting fits no turn.
     */
    turns?: Readonly<Record<string, number>>;
    /**
     * Each declared elbow support frame, world, by role name, for a fitted
     * tabletop clasp. Its origin is the material point on the face.
     */
    elbows?: Readonly<Record<string, IAutoMovieRigidTransform>>;
  }

  /**
   * The name of a meeting kind in `AutoMovieMotionHumanMeeting.KINDS`, the one
   * closed table of contacts made together. It grows additively, each entry
   * with its sources.
   */
  export type Kind =
    | "handshake"
    | "highFive"
    | "lowFive"
    | "fistBump"
    | "kissHand"
    | "toast"
    | "handover"
    | "relayPass"
    | "backToBack"
    | "armWrestle";

  /**
   * A meeting kind as data: its roles, each role's contact, and the timing of
   * the approach and the contact. `AutoMovieMotionHumanMeeting.share` reads
   * it, so an act states only who plays each role with which hand, the prop,
   * and a given second or hold.
   *
   * The contact lies on the line between the roles, at the mean of the hand
   * contacts' heights and the same share of each hand role's reach. A role
   * whose contact is a site of its own body turns about its hips to bring it.
   */
  export interface IKind {
    /**
     * The roles, at least two, each named once; the law names its role among
     * these.
     */
    roles: readonly IKindRole[];

    /** The approach and the contact's dwell. */
    timing: IKindTiming;

    /** Where the entry's contacts and timing come from. */
    source: string;

    /**
     * Maximum displacement of the held contact, in metres, such as a
     * handshake's pump. When both roles are present, shared placement
     * reserves this much from each hand role's estimated reach. The fitted
     * arm goals check the actual wrist reach and hand attitude. Defaults to 0.
     */
    amplitude?: number;
  }

  /** One role of a meeting kind and the contact it makes. */
  export interface IKindRole {
    /** The role's name, unique within the kind (`giver`, `presenter`). */
    name: string;

    /** The contact the role makes. */
    contact: IKindContact;
  }

  /**
   * A role's contact: a surface of its acting hand at a height band, or a site
   * of its own body brought to the meeting.
   */
  export type IKindContact =
    | IAutoMovieMotionHumanMeetingKindHand
    | IAutoMovieMotionHumanMeetingKindSite;

  /**
   * Which way a contacting hand surface faces: toward the partner along the
   * floor, up, down, or across toward the body's midline (a handshake's palm,
   * turned toward the side opposite the acting hand).
   */
  export type KindFacing = "partner" | "up" | "down" | "medial";

  /** The timing of a meeting kind. */
  export interface IKindTiming {
    /**
     * The width of the contact, metres, as an aimed movement's goal. Each
     * role's approach is a Fitts reach onto it at the role's own skill
     * (`AutoMovieMotionHumanVariation.accuracy`).
     */
    width: number;

    /** What follows the contact and for how long. */
    dwell: IKindDwell;
  }

  /**
   * The contact's dwell: held (a handshake, a toast) or a rebound that parts
   * as it lands (a high five), with its cited seconds across skill. The longest
   * role's reading is the meeting's.
   */
  export interface IKindDwell {
    /** Whether the contact is held or rebounds. */
    type: "hold" | "rebound";

    /** The dwell's seconds across skill. */
    seconds: IAutoMovieMotionHumanVariation.IRange;
  }

  /** A cue given to an entity (`AutoMovieMotionHumanMeeting.cue`). */
  export interface ICue {
    /** The act's phases the instant is named on. */
    phases: IAutoMovieMotionHumanPhases<string>;
    /** The cued entity: a horse, a dog, a vehicle. */
    entity: string;
    /** The cue's name in the entity's vocabulary (`legAid`, `whip`, `halt`). */
    name: string;
    /** The instant the cue is given at. */
    at: string;
  }

  /** A partner's event waited on (`AutoMovieMotionHumanMeeting.wait`). */
  export interface IWait {
    /**
     * The partner: another action's anchor, or an entity's id whose plan names
     * the event among its instants.
     */
    partner: string;
    /** The partner's event. */
    event: string;
    /**
     * The reaction delay, seconds; the performer's draw of the generic
     * reaction range (`AutoMovieMotionHumanVariation.reaction`) when absent.
     */
    delay?: number;
  }

  /**
   * A two-person key pose to adapt to the meeting's performers
   * (`AutoMovieMotionHumanMeeting.mesh`): the pose as solved on two reference
   * bodies, placed in the meeting's frame, and the joint pairs it holds in
   * contact.
   */
  export interface IMesh {
    /**
     * The meeting the pose is placed in: its roles name the performers whose
     * bodies the pose is adapted to, and its frame places the result.
     */
    meeting: IAutoMovieMotionMeeting;

    /**
     * The two roles in mesh order: the first role's joints are each contact's
     * `a`, the second's its `b`.
     */
    roles: readonly [string, string];

    /** The key pose of each role, by role name. */
    pose: Readonly<Record<string, IMeshKey>>;

    /**
     * The contacts the pose holds: a joint of the first role on a joint of the
     * second, each kept at the offset the key pose gives it.
     */
    contacts: readonly IMeshContact[];
  }

  /** One role's body at the key pose. */
  export interface IMeshKey {
    /** The reference body the pose was solved on. */
    body: IAutoMovieMotionHumanBody;

    /**
     * Its resolved bones at the key pose, solved with the meeting's frame at
     * the world origin heading +Z, so each `worldPosition` reads as the meeting
     * frame's left, up and forward metres.
     */
    bones: IAutoMovieResolvedBones;
  }

  /**
   * A contact of the key pose: a joint of the first role on a joint of the
   * second.
   */
  export interface IMeshContact {
    /** The first role's joint. */
    a: AutoMovieHumanoidBone;

    /** The second role's joint. */
    b: AutoMovieHumanoidBone;
  }

  /** The key pose adapted to the meeting's performers. */
  export interface IMeshed {
    /** Each role's adapted pose, by role name. */
    roles: Readonly<Record<string, IMeshRole>>;
  }

  /** One role's adapted pose, in world metres where the meeting stands. */
  export interface IMeshRole {
    /** Its adapted joints, world metres. */
    joints: readonly (IAutoMovieVector3 | undefined)[];

    /** How far its hips moved from the key pose, world metres. */
    shift: IAutoMovieVector3;

    /**
     * Its limb goals: each wrist and ankle on its adapted joint, bent toward
     * its adapted elbow or knee, world metres.
     */
    limbs: IAutoMovieMotionHumanPosture["limbs"];
  }

  /**
   * Two performers joined while they move (`AutoMovieMotionHumanMeeting.link`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ILink<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The partner's subject. */
    partner: string;

    /** The leader's earlier placed action, required for `follow`. */
    anchor?: string;

    /** Seconds the follower's footfalls lag, or its seeded touch response. */
    delay?: number;

    /** The performer's touches on the partner, at least one. */
    holds: readonly ILinkHold[];

    /**
     * `lead` moves by the act's own base and the holds follow; `follow` keeps
     * a fixed world offset on the leader's straight, grounded walk, stepping
     * after it while keeping the holds on the leader's current frames.
     */
    role: "lead" | "follow";

    /**
     * How the follower gives to the leader, as a damped spring between the
     * two. The straight-walk follower currently refuses a spring request.
     */
    compliance?: ICompliance;

    /** The holds close. */
    start: Instant;

    /** The holds open; held past the act when absent. */
    end?: Instant;
  }

  /** One touch of a link. */
  export interface ILinkHold {
    /** The performer's effector: a hand, a forearm, an elbow or the trunk. */
    effector: IAutoMovieMotionHumanEffector;

    /** The partner's region it stays on. */
    on: IAutoMovieMotionFrameTargetSite;

    /** `grip` closes the hand on it; `bear` lays the effector there. */
    kind: "grip" | "bear";
  }

  /** How a follower gives to its leader. */
  export interface ICompliance {
    /** Seconds the follower's steps lag the leader's, 0 or more. */
    delay: number;

    /** The spring's natural frequency, hertz, positive. */
    frequency: number;

    /** The spring's damping ratio, positive; 1 is critical. */
    damping: number;
  }

  /**
   * The contacts of three or more performers
   * (`AutoMovieMotionHumanMeeting.group`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IGroup<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The performers in planning order; each performer's act gives the same. */
    members: readonly string[];

    /** Every contact between two members, opening and closing at instants. */
    contacts: readonly IGroupContact<Instant>[];

    /**
     * Metres kept between members that share no open contact, 0 or more; the
     * defaults key `clearance.partner` when absent.
     */
    margin?: number;
  }

  /**
   * One contact between two members of a group.
   *
   * @template Instant The instants the phases name.
   */
  export interface IGroupContact<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The member that makes the contact. */
    by: string;

    /** Its effector. */
    effector: IAutoMovieMotionHumanEffector;

    /** The other member's region it lies on, whose `entity` is that member. */
    on: IAutoMovieMotionFrameTargetSite;

    /** `grip` closes the hand, `bear` rests a share of weight, `touch` neither. */
    kind: "grip" | "bear" | "touch";

    /** The share of `by`'s weight a `bear` puts on `on`, 0 to 1; 0 when absent. */
    load?: number;

    /** The contact opens; open as the act enters when absent. */
    start?: Instant;

    /** The contact closes; open past the act when absent. */
    end?: Instant;
  }
}
