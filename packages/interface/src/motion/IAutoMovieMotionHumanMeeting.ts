import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieResolvedBone } from "../pose/IAutoMovieResolvedBone";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieHumanoidRegion } from "../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieMotionHumanBody } from "./IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanHand } from "./IAutoMovieMotionHumanHand";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanTargetGrid } from "./IAutoMovieMotionHumanTargetGrid";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionMeeting } from "./IAutoMovieMotionMeeting";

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
  export interface IShare {
    /** The meeting's kind, an entry of `AutoMovieMotionHumanMeeting.KINDS`. */
    kind: Kind;
    /**
     * Its roles, each a role the kind's entry declares; every role's law gives
     * the same list.
     */
    roles: readonly IShareRole[];
    /** The prop the meeting passes or touches; none when absent. */
    prop?: string;
    /**
     * The film second the contact falls at, given; computed from the roles'
     * reaches when absent.
     */
    at?: number;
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
     * Each role's contact frame, world, by role name: at the contact point,
     * facing the meeting's heading, its `+Y` turned onto the outward normal of
     * that role's contacting surface.
     */
    frames: Readonly<Record<string, IAutoMovieRigidTransform>>;
    /** The contact's second, since the action's start. */
    at: number;
    /**
     * Each hand role's turn of its palm about the contact's normal, degrees,
     * by role name: the clasp a handshake chooses so the open hands clear the
     * partner's forearm. None for a kind that chooses no turn.
     *
     * @todo Not implemented: no kind gives it yet.
     */
    turns?: Readonly<Record<string, number>>;
    /**
     * Each role's elbow frame on the table, world, by role name: where an
     * arm-wrestler's elbow stays planted. Only `armWrestle` gives it.
     *
     * @todo Not implemented: `armWrestle` throws until its body lands.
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
   * the approach and the contact. Meeting evaluates it
   * (`AutoMovieMotionHumanMeeting.share`), so a law states only what the entry
   * leaves open: who plays each role with which hand, the prop, and a given
   * second or hold.
   *
   * The place rule is the entry-independent one Meeting owns: the contact lies
   * at the mean of the hand contacts' band heights on the line between the
   * roles, at the same share of each hand role's reach; a role whose contact is
   * a site of its own body brings that site there by turning about its hips.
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
     * How far the contact moves about its place while it is held, metres: a
     * handshake's pump. Each hand role's reach to the contact is its straight
     * arm less this, so the whole motion stays within the arm. None when
     * absent.
     *
     * @todo Not implemented: the placement does not yet subtract it.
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
  export type IKindContact = IKindHand | IKindSite;

  /** A hand surface held at a height band, with the way it faces. */
  export interface IKindHand {
    /** The variant's tag. */
    type: "hand";

    /** The contacting surface of the role's acting hand. */
    surface: IAutoMovieMotionHumanHand.Surface;

    /** The hand's shape at the contact. */
    shape: IAutoMovieMotionHumanHand.Shape;

    /**
     * The height band the role brings the hand to, on its own body; the
     * contact lies at the mean of the hand roles' bands.
     */
    height: IAutoMovieMotionHumanTargetGrid.Height;

    /** Which way the surface's outward normal faces at the contact. */
    facing: KindFacing;
  }

  /**
   * A site of the role's own body brought to the meeting by turning the trunk
   * about the hips, as a kiss brings the lips to a presented hand.
   */
  export interface IKindSite {
    /** The variant's tag. */
    type: "site";

    /** The region of the role's body that makes the contact. */
    region: AutoMovieHumanoidRegion;
  }

  /**
   * Which way a contacting hand surface faces: toward the partner along the
   * floor, up, down, or across toward the body's midline (a handshake's palm,
   * turned toward the side opposite the acting hand).
   */
  export type KindFacing = "partner" | "up" | "down" | "medial";

  /** The timing of a meeting kind. */
  export interface IKindTiming {
    /**
     * The width of the contact, metres, as an aimed movement's goal: each
     * role's approach from its hand at rest is a Fitts reach onto it
     * (`AutoMovieMotionHumanVariation.accuracy`) at the role's own skill.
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
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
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
    joints: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieVector3>;

    /** How far its hips moved from the key pose, world metres. */
    shift: IAutoMovieVector3;

    /**
     * Its limb goals: each wrist and ankle on its adapted joint, bent toward
     * its adapted elbow or knee, world metres.
     */
    limbs: IAutoMovieMotionHumanPosture["limbs"];
  }
}
