import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieResolvedBones } from "../../../pose/IAutoMovieResolvedBones";
import type { IAutoMovieMotionHumanActionPlan } from "../action/IAutoMovieMotionHumanActionPlan";
import type { IAutoMovieMotionHumanContactWindow } from "../contact/IAutoMovieMotionHumanContactWindow";

/**
 * A motion as the audit reads it: displayed bones at any film second and the
 * placed actions with their declared contact windows.
 *
 * `AutoMovieMotionHumanPerformance` is one such motion, and the audit reads nothing else of
 * it, so the same checks run on a performance, on a recorded clip replayed
 * through forward kinematics, or on a motion a test builds by hand to prove a
 * check catches a defect.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanAuditMotion {
  /** The motion's length, film seconds. */
  readonly end: number;

  /**
   * A person's displayed bones.
   *
   * @param subject The person.
   * @returns The reader of the bones, world frame, from film seconds within the
   *   motion.
   */
  bones(subject: string): (t: number) => IAutoMovieResolvedBones;

  /**
   * A person's placed actions, in film order.
   *
   * @param subject The person.
   * @returns The actions; empty for a motion that declares no contact.
   */
  segments(subject: string): readonly IAutoMovieMotionHumanAuditMotion.ISpan[];

  /**
   * The world frame of a contact's support at a film second: a prop's frame, or
   * the frame of the supporting person's bone. A planted contact holds its
   * place in this frame, so a foot planted on a moving deck, tread or saddle is
   * read where it stands on that support, not where the support carried it.
   * Absent, every support is taken as fixed in the world, as on a motion with
   * no props.
   *
   * @param support The support a contact window declares.
   * @returns The reader of the support's frame, world metres, from film seconds
   *   within the motion; the ground's is the identity raised to its height.
   */
  support?(
    support: IAutoMovieMotionHumanContactWindow.ISupport,
  ): (t: number) => IAutoMovieRigidTransform;

  /**
   * Whether water carries a person at a film second: inside a body of water the
   * water, not a floor, bears the body, so the audit reads a floor under them
   * only where a ground contact declares one (a foot on the pool floor).
   * Absent, no one is ever in water. Out of water the floor is the ground their
   * bearing contacts declare.
   *
   * @param subject The person.
   * @returns The reader of whether the person is in water, from film seconds
   *   within the motion.
   */
  water?(subject: string): (t: number) => boolean;
}

/** Companion types and readers of {@link IAutoMovieMotionHumanAuditMotion}. */
export namespace IAutoMovieMotionHumanAuditMotion {
  /** One placed action: its span on the film and the contacts its plan declares. */
  export interface ISpan {
    /** The action's name, for findings. */
    name: string;

    /** Where the action's own clock starts, film seconds. */
    offset: number;

    /** Where the action takes the body over, film seconds. */
    entryTime: number;

    /** Where it ends, film seconds. */
    end: number;

    /**
     * Override the action's balance judgement. A solver-owned root sets this
     * to false. When absent the audit reads the plan's motion windows.
     */
    physical?: boolean;

    /** The part of the plan the audit reads. */
    plan: ISpanPlan;
  }

  /** The action-local timing, contacts and optional balance the audit reads. */
  export interface ISpanPlan extends Pick<
    IAutoMovieMotionHumanActionPlan,
    "end" | "balanceWindow" | "physicalWindow"
  > {
    /** The contact windows the plan declares. */
    contacts: readonly IAutoMovieMotionHumanContactWindow[];

    /** Whether the prepared action stages a physical outcome. */
    physical?: boolean;
  }

  /** A contact window in film seconds, clipped to its action's span. */
  export interface IWindow {
    /** The action that declares it. */
    action: string;

    /** The declared window. */
    contact: IAutoMovieMotionHumanContactWindow;

    /** Start, film seconds. */
    start: number;

    /** End, film seconds. */
    end: number;
  }
}
