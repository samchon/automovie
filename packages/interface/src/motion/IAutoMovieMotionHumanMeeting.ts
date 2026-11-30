import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieResolvedBone } from "../pose/IAutoMovieResolvedBone";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanBody } from "./IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionMeeting } from "./IAutoMovieMotionMeeting";
import type { IAutoMovieMotionMeetingKind } from "./IAutoMovieMotionMeetingKind";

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
    /** The meeting's kind. */
    kind: IAutoMovieMotionMeetingKind;
    /** Its roles. */
    roles: readonly IShareRole[];
    /** The prop the meeting passes or touches; none when absent. */
    prop?: string;
    /**
     * The film second the contact falls at, given; computed from the roles'
     * reaches when absent.
     */
    at?: number;
  }

  /** One shared contact for every role of a meeting. */
  export interface IShared {
    /** The meeting record. */
    meeting: IAutoMovieMotionMeeting;
    /** Each role's contact frame, world, by role name. */
    frames: Readonly<Record<string, IAutoMovieRigidTransform>>;
    /** The contact's second, since the action's start. */
    at: number;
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
