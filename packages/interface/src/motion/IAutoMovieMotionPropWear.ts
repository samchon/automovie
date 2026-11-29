import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionTarget } from "./IAutoMovieMotionTarget";

/**
 * A planned prop attachment to a humanoid bone beginning at a share of the
 * action's duration. Performance placement applies the attachment after the
 * action's wear event.
 */
export interface IAutoMovieMotionPropWear {
  /** The prop's subject. */
  prop: string;

  /** The bone it rides. */
  bone: AutoMovieHumanoidBone;

  /** Share of this action from which the prop is worn. */
  from: number;

  /**
   * The performer whose bone it rides, so one person can dress another; the
   * performer of the action when absent.
   */
  wearer?: string;

  /**
   * A second part the worn prop binds the worn bone to, as handcuffs bind both
   * wrists or a rope binds a wrist to a chair; a prop that binds nothing when
   * absent.
   */
  link?: IAutoMovieMotionPropWear.ILink;
}

/** Companion types of {@link IAutoMovieMotionPropWear}. */
export namespace IAutoMovieMotionPropWear {
  /**
   * The second end of a binding: while the prop is worn, the bound ends keep
   * the places they had when it was put on, never more than `slack` apart,
   * until a later grip takes the prop off and the parts are freed.
   */
  export type ILink = Link | ISavedBone | ISavedTarget;

  /** The tagged second end of a binding; saved records omit the tag. */
  export type Link = IBone | ITarget;

  /** A binding to another of the wearer's bones, such as the other wrist. */
  export interface IBone extends ISlack {
    /** Discriminant of a binding to a second bone. */
    type: "bone";
    /**
     * The wearer's other bound bone, such as the other wrist; absent when the
     * prop binds to a target.
     */
    bone: AutoMovieHumanoidBone;

    /** Never present: a bone binding names no scene target. */
    target?: never;
  }

  /** A binding to a scene point, such as a chair's back. */
  export interface ITarget extends ISlack {
    /** Discriminant of a binding to a scene target. */
    type: "target";
    /**
     * The scene point the worn bone is bound to, such as a chair's back; absent
     * when the prop binds a second bone.
     */
    target: IAutoMovieMotionTarget;

    /** Never present: a target binding names no second bone. */
    bone?: never;
  }

  interface ISavedBone extends Omit<IBone, "type"> {
    type?: never;
  }

  interface ISavedTarget extends Omit<ITarget, "type"> {
    type?: never;
  }

  interface ISlack {
    /**
     * The most the two ends may separate, metres: a chain's or a rope's free
     * length.
     */
    slack: number;
  }
}
