import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieResolvedBones } from "../../../../pose/IAutoMovieResolvedBones";
import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanSideRule } from "../../../command/IAutoMovieMotionHumanSideRule";
import type { IAutoMovieMotionContactFreedom } from "../../../contact/IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "../../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetMeeting } from "../../../frame/IAutoMovieMotionFrameTargetMeeting";
import type { IAutoMovieMotionFrameTargetSite } from "../../../frame/IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionHumanVariation } from "../../authoring/IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionHumanArmWrestle } from "../../body/IAutoMovieMotionHumanArmWrestle";
import type { IAutoMovieMotionHumanBody } from "../../body/IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanHand } from "../../hand/IAutoMovieMotionHumanHand";
import type { IAutoMovieMotionHumanPreparedPart } from "../../performance/IAutoMovieMotionHumanPreparedPart";
import type { IAutoMovieMotionHumanPhases } from "../../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPhasesRanged } from "../../timing/IAutoMovieMotionHumanPhasesRanged";
import type { IAutoMovieMotionHumanMeetingKindSite } from "../locomotion/IAutoMovieMotionHumanMeetingKindSite";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanMeetingKindHand } from "./IAutoMovieMotionHumanMeetingKindHand";
import type { IAutoMovieMotionHumanTargetGrid } from "./IAutoMovieMotionHumanTargetGrid";

/**
 * Contracts of contacts that several performers make together
 * (`AutoMovieMotionHumanMeeting`).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanMeeting {
  /** One role of a shared meeting: who plays it, with which hand. */
  export interface IShareRole {
    /** The role's name. */
    name: string;

    /** The performer. */
    subject: string;

    /**
     * The hand that makes the contact, or the rule that names it. The compiler
     * reads the rule as the meeting is entered.
     */
    side: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule;
  }

  /** A contact made together by its roles. */
  export type IShare = IShareOrdinary | IShareArmWrestle;

  /** The roles of a meeting. */
  export interface IShareRoles {
    /**
     * Every role the kind declares, once each and in the same order for every
     * performer.
     *
     * @minItems 2
     */
    roles: readonly IShareRole[];
  }

  /** A contact placed by its kind's entry. */
  export interface IShareOrdinary extends IShareRoles {
    /** The entry in `AutoMovieMotionHumanMeeting.kinds()`. */
    kind: Exclude<Kind, "armWrestle">;

    /** The prop the meeting passes or touches; none when absent. */
    prop?: string;

    /**
     * The shared contact frame. For a hand contact its origin is the contact
     * point and its orientation belongs to the first listed role. The second
     * role opposes +Y while preserving whichever tangent axis lies closer to
     * world vertical.
     *
     * Omission requires both measured reaches and `placement` height and facing
     * requirements. Refuse when those placement requirements are unavailable.
     */
    at?: IAutoMovieMotionFrameTarget;

    /**
     * Generic placement and contact orientation requirements declared by the
     * motion template when `at` is omitted or when opposing a fist surface.
     */
    placement?: ISharePlacement;
  }

  /** Generic placement and orientation requirements for an ordinary meeting. */
  export interface ISharePlacement {
    /** Anatomical height band read from each participant's measured body. */
    height?: IAutoMovieMotionHumanTargetGrid.Height;

    /** Direction the first role's contacting surface normal (+Y) faces. */
    facing?: KindFacing;

    /** Preferred direction of the contacting surface's tangent (+Z) axis. */
    roll?: KindFacing;
  }

  /** Two seated performers' hands clasped over their planted elbows. */
  export interface IShareArmWrestle extends IShareRoles {
    /** The fixed tabletop contact. */
    kind: "armWrestle";

    /**
     * The still faces that carry the elbows, by role. Each elbow is planted where
     * its own seated arm brings the hand to the clasp.
     */
    elbows: Readonly<
      Record<"first" | "second", IAutoMovieMotionHumanArmWrestle.IParamsPad>
    >;

    /**
     * The world point the clasp stands over, metres. Its height is the surface's.
     * The fingers point up, and both arms settle the clasp's height and the way
     * the palms face.
     */
    over: IAutoMovieVector3;

    /** The table face under the clasp. */
    surface: IAutoMovieMotionHumanArmWrestle.IParamsPad;
  }

  /** A contact as its roles declare it. */
  export interface IShared {
    /**
     * Each role's place, by role name. Its +Y leaves the role's contacting
     * surface, and its +Z runs along the fingers of a hand.
     */
    frames: Readonly<Record<string, IAutoMovieMotionFrameTargetMeeting>>;

    /** The contact's width, metres, the goal of an `aimed` approach. */
    width: number;

    /** Positive authored contact seconds or a cited range resolved at the performer's skill. */
    dwell: number | IAutoMovieMotionHumanPhasesRanged;

    /**
     * How far the held contact moves either way, metres, as a handshake pumps;
     * none when absent.
     */
    amplitude?: number;
  }

  /** A hand closed round a partner's hand. */
  export interface IClasp<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The partner's subject. */
    partner: string;

    /** The performer's hand. */
    side: AutoMovieHumanSide;

    /**
     * The partner's hand. The same side when absent, as in a handshake; people
     * who walk side by side join opposite ones.
     */
    partnerSide?: AutoMovieHumanSide;

    /** How the fingers meet. The hand's grip alone shapes them when absent. */
    fingers?: IAutoMovieMotionHumanHand.Joining;

    /** The instant the fingers are closed. */
    start: Instant;

    /** The instant they start to open; held to the action's end when absent. */
    end?: Instant;
  }

  /**
   * The name of a meeting kind in `AutoMovieMotionHumanMeeting.kinds()`.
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
   * the approach and the contact.
   *
   * The contact lies on the line between the roles, at the mean of the hand
   * contacts' heights and the same share of each hand role's reach. A role
   * whose contact is a site of its own body turns about its hips to bring it.
   */
  export interface IKind {
    /**
     * The roles, each named once.
     *
     * @minItems 2
     */
    roles: readonly IKindRole[];

    /** The approach and the contact's dwell. */
    timing: IKindTiming;

    /** Where the entry's contacts and timing come from. */
    source: string;

    /**
     * How far the held contact moves either way, metres, such as a handshake's
     * pump; none when absent.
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
    /** The width of the contact, metres, as an aimed movement's goal. */
    width: number;

    /** What follows the contact and for how long. */
    dwell: IKindDwell;
  }

  /**
   * The contact's dwell: held (a handshake, a toast) or a rebound that parts
   * as it lands (a high five), with its cited seconds across skill.
   */
  export interface IKindDwell {
    /** Whether the contact is held or rebounds. */
    type: "hold" | "rebound";

    /** The dwell's seconds across skill. */
    seconds: IAutoMovieMotionHumanVariation.IRange;
  }

  /** Another performer's or an entity's event to wait for. */
  export interface IWait {
    /** The other action's anchor, or the id of an entity whose plan names the event. */
    partner: string;

    /** The event. */
    event: string;

    /** Seconds after the event; the performer's own reaction time when absent. */
    delay?: number;
  }

  /**
   * A key pose of two or more performers, as solved on reference bodies, with the
   * joints it keeps together.
   *
   * @template Instant The instants the phases name.
   */
  export interface IMesh<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The role this performer plays. */
    role: string;

    /**
     * Each role's performer.
     *
     * @minItems 2
     */
    roles: readonly Pick<IShareRole, "name" | "subject">[];

    /** The frame the key pose stands in. */
    frame: IAutoMovieMotionFrameTarget;

    /** The key pose of each role, by role name. */
    pose: Readonly<Record<string, IMeshKey>>;

    /** The joints of different performers kept together. */
    contacts: readonly IMeshContact[];

    /** Joints held at fixed points of the frame; none when absent. */
    anchors?: readonly IMeshAnchor[];

    /** The instant the pose is reached. */
    start: Instant;

    /** The instant it is left; held to the action's end when absent. */
    end?: Instant;
  }

  /** One role's body at the key pose. */
  export interface IMeshKey {
    /** The reference body the pose was solved on. */
    body: IAutoMovieMotionHumanBody;

    /**
     * Its resolved bones at the key pose, with the pose's frame at the world
     * origin heading +Z.
     */
    bones: IAutoMovieResolvedBones;
  }

  /** A key pose contact between joints of different performers. */
  export interface IMeshContact {
    /** The first joint. */
    a: IMeshJoint;

    /** The second joint. */
    b: IMeshJoint;

    /**
     * First joint minus second, metres in the pose's frame; the key pose's own
     * offset when absent.
     */
    offset?: IAutoMovieVector3;
  }

  /** A joint held at an authored point, such as a planted ankle. */
  export interface IMeshAnchor extends IMeshJoint {
    /** The fixed point, metres in the pose's frame. */
    point: IAutoMovieVector3;
  }

  /** A joint of one role. */
  export interface IMeshJoint {
    /** The role. */
    role: string;

    /** The joint. */
    bone: AutoMovieHumanoidBone;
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

    /** The partner's earlier placed action, required for `follow` and segment bearing. */
    anchor?: string;

    /** Seconds the follower's footfalls lag, or its seeded touch response. */
    delay?: number;

    /**
     * The performer's touches on the partner, at least one.
     *
     * @minItems 1
     */
    holds: readonly ILinkHold<Instant>[];

    /**
     * `lead` moves by the act's own base and the holds follow. `follow` steps
     * after the leader's walk at the offset it was entered at.
     */
    role: "lead" | "follow";

    /** How the follower gives to the leader; rigid when absent. */
    compliance?: ICompliance;

    /** The holds close. */
    start: Instant;

    /** The holds open; held past the act when absent. */
    end?: Instant;
  }

  /**
   * One touch of a link.
   *
   * @template Instant The instants the phases name.
   */
  export interface ILinkHold<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** A hand, posterior elbow, forearm midpoint or sternum. */
    effector: IAutoMovieMotionHumanEffector;

    /** The partner's region it stays on. A sternum hold uses `upperBack`. */
    on: IAutoMovieMotionFrameTargetSite;

    /** `grip` closes the hand on it; `bear` lays the effector there. */
    kind: "grip" | "bear";

    /** The instant this touch closes; the link's `start` when absent. */
    start?: Instant;

    /** The instant this touch opens; the link's `end` when absent. */
    end?: Instant;

    /**
     * Where the two bodies carry the touch, read throughout: joined hands held
     * out at the shoulders' height, or raised over a partner who turns beneath
     * them. Both arms and both bodies share the way there. The touch goes where
     * the two bodies bring it when absent.
     */
    at?: IAutoMovieMotionFrameTarget;

    /**
     * What the joined surfaces may turn or slide freely, such as fingers that
     * turn in a palm above a turning partner. The touch keeps the turn it closed
     * with when absent.
     */
    freedom?: IAutoMovieMotionContactFreedom;
  }

  /** How a follower gives to its leader. */
  export interface ICompliance {
    /** Seconds the follower's steps lag the leader's, 0 or more. */
    delay: number;

    /**
     * The spring's natural frequency, hertz, positive.
     *
     * @exclusiveMinimum 0
     */
    frequency: number;

    /**
     * The spring's damping ratio, positive; 1 is critical.
     *
     * @exclusiveMinimum 0
     */
    damping: number;
  }

  /** A prepared walk for each role of one compliant link. */
  export interface IPreparedLinkPair {
    /** The leader's prepared walk. */
    leader: IPreparedLinkRole;

    /** The follower's prepared walk. */
    follower: IPreparedLinkRole;
  }

  /** The context identity and ready-to-compose base of one linked performer. */
  export interface IPreparedLinkRole {
    /** The performer's subject id. */
    subject: string;

    /** The performer's body. */
    body: IAutoMovieMotionHumanBody;

    /** Film second of the performer's action time zero. */
    offset: number;

    /** The performer's ready-to-compose base. */
    part: IAutoMovieMotionHumanPreparedPart;
  }

  /** Select this performer's base from the prepared pair. */
  export interface ILinkPairPart {
    /** The pair prepared for both performers. */
    pair: IPreparedLinkPair;
  }
}
