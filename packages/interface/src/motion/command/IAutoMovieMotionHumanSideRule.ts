import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";
import type { IAutoMovieMotionFrameTarget } from "../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/**
 * Which side of the performer acts, named by what decides it. The compiler
 * reads it when the action is entered.
 */
export type IAutoMovieMotionHumanSideRule =
  | IAutoMovieMotionHumanSideRule.IStance
  | IAutoMovieMotionHumanSideRule.IDominant
  | IAutoMovieMotionHumanSideRule.IHolder
  | IAutoMovieMotionHumanSideRule.IIncoming
  | IAutoMovieMotionHumanSideRule.ILifted
  | IAutoMovieMotionHumanSideRule.IStrain
  | IAutoMovieMotionHumanSideRule.IToward;

/** The variants of {@link IAutoMovieMotionHumanSideRule}. */
export namespace IAutoMovieMotionHumanSideRule {
  /** A side of the stance the performer is entered in. */
  export interface IStance {
    /** The variant's tag. */
    readonly type: "stance";

    /**
     * The foot that stands farther along the heading, or the other one.
     * A lifted foot leads a foot that bears.
     */
    readonly foot: "lead" | "rear";

    /** Resolve a level stance. An unresolved tie refuses this side read. */
    readonly otherwise?: IAutoMovieMotionHumanSideRule;
  }

  /** The performer's preferred hand or foot, or the other one. */
  export interface IDominant {
    /** The variant's tag. */
    readonly type: "dominant";

    /** The limb whose preference decides. */
    readonly limb: "hand" | "foot";

    /** The person whose preference decides; the performer when absent. */
    readonly of?: string;

    /** Take the side that is not preferred. */
    readonly other?: true;
  }

  /** The hand that holds a prop as the action is entered, or the other one. */
  export interface IHolder {
    /** The variant's tag. */
    readonly type: "holder";

    /** The held prop's subject. */
    readonly prop: string;

    /**
     * The person whose hand holds it, read from the prop's displayed holder as
     * the action is entered; the performer when absent.
     */
    readonly of?: string;

    /** Take the hand that does not hold it. */
    readonly other?: true;

    /**
     * Resolve a shared or absent grip. Without a decision the side read fails.
     */
    readonly otherwise?: IAutoMovieMotionHumanSideRule;
  }

  /**
   * The performer's side that another placed action strikes: the struck
   * region's own side, or for a central region the side the acting limb comes
   * in on.
   */
  export interface IIncoming {
    /** The variant's tag. */
    readonly type: "incoming";

    /** The anchor of the other performer's action. */
    readonly against: IAutoMovieMotionPerformance.IActionKey;

    /** Take the side that is not struck. */
    readonly other?: true;
  }

  /** The foot an interrupted action left in the air, or the one that bears. */
  export interface ILifted {
    /** The variant's tag. */
    readonly type: "lifted";

    /** Take the foot that bears instead. */
    readonly other?: true;

    /** What decides when both feet bear, or neither does. */
    readonly otherwise: IAutoMovieMotionHumanSideRule;
  }

  /**
   * The hand that a goal strains less.
   *
   * Where neither hand reaches, the hand with the larger remaining reach acts.
   * A tie needs an explicit decision.
   */
  export interface IStrain {
    /** The variant's tag. */
    readonly type: "strain";

    /** The goal the two hands are compared on, read as the action is entered. */
    readonly goal: Omit<IAutoMovieMotionHumanReach.ISide, "time">;

    /** Resolve an equal measurement. Without a decision the side read fails. */
    readonly otherwise?: IAutoMovieMotionHumanSideRule;
  }

  /** The performer's side that a place lies on, or the other one. */
  export interface IToward {
    /** The variant's tag. */
    readonly type: "toward";

    /** The place, read as the action is entered. */
    readonly target: IAutoMovieMotionFrameTarget;

    /** Take the side away from the place. */
    readonly other?: true;
  }
}
