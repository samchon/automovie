import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanHand } from "./IAutoMovieMotionHumanHand";

/**
 * A point of a person that makes a contact: a hand surface, a foot point, the
 * head, the pelvis, a knee, an elbow, a forearm, the back, or a point of a prop
 * the person holds or wears.
 *
 * Each effector has a frame: its origin at the contact point and its +Y the
 * outward normal of the surface that touches (out of the palm for a palm,
 * down out of the sole for a foot, out of the face for the forehead), so a
 * goal's `contact` alignment lays that surface on the target.
 *
 * A held prop's point (`IHeld`) is an effector of the person too: a tool's
 * tip on the work, a hat's band onto the crown, a ring's hole onto a finger.
 * Use it, not the holding hand, whenever the prop's point must land: the
 * command that places it moves the holding hand by the inverse of the hand's
 * hold on the prop, so the prop's point reaches the target while the hand
 * keeps its grip.
 */
export type IAutoMovieMotionHumanEffector =
  | IAutoMovieMotionHumanEffector.IHand
  | IAutoMovieMotionHumanEffector.IFoot
  | IAutoMovieMotionHumanEffector.IHead
  | IAutoMovieMotionHumanEffector.IPelvis
  | IAutoMovieMotionHumanEffector.IKnee
  | IAutoMovieMotionHumanEffector.IElbow
  | IAutoMovieMotionHumanEffector.IForearm
  | IAutoMovieMotionHumanEffector.IShin
  | IAutoMovieMotionHumanEffector.IBack
  | IAutoMovieMotionHumanEffector.IChest
  | IAutoMovieMotionHumanEffector.IHeld
  | IAutoMovieMotionHumanEffector.IWorn;

/** The variants of {@link IAutoMovieMotionHumanEffector}. */
export namespace IAutoMovieMotionHumanEffector {
  /** A hand surface. */
  export interface IHand {
    /** The variant's tag. */
    type: "hand";
    /** The hand. */
    side: AutoMovieHumanSide;
    /** The surface; the palm centre when absent. */
    surface?: IAutoMovieMotionHumanHand.Surface;
  }

  /** A foot point. */
  export interface IFoot {
    /** The variant's tag. */
    type: "foot";
    /** The foot. */
    side: AutoMovieHumanSide;
    /**
     * The point that bears: the ball, the heel, the whole sole or the toe
     * tip; the sole when absent.
     */
    point?: "ball" | "heel" | "sole" | "toe";
  }

  /** A head point. */
  export interface IHead {
    /** The variant's tag. */
    type: "head";
    /** The point; the forehead when absent. */
    point?:
      | "forehead"
      | "crown"
      | "mouth"
      | "chin"
      | "back"
      | "templeLeft"
      | "templeRight"
      | "cheekLeft"
      | "cheekRight";
  }

  /** The pelvis: the seat bones' midpoint or one hip. */
  export interface IPelvis {
    /** The variant's tag. */
    type: "pelvis";
    /** The point; the seat bones when absent. */
    point?: "seat" | "leftHip" | "rightHip";
  }

  /** A knee's front. */
  export interface IKnee {
    /** The variant's tag. */
    type: "knee";
    /** The knee. */
    side: AutoMovieHumanSide;
  }

  /** An elbow's point. */
  export interface IElbow {
    /** The variant's tag. */
    type: "elbow";
    /** The elbow. */
    side: AutoMovieHumanSide;
  }

  /** A forearm's ulnar edge, at a share of the way from elbow to wrist. */
  export interface IForearm {
    /** The variant's tag. */
    type: "forearm";
    /** The forearm. */
    side: AutoMovieHumanSide;
    /** The share from the elbow (0) to the wrist (1); 0.5 when absent. */
    at?: number;
  }

  /**
   * A shin's front, at a share of the way from knee to ankle: a round kick's
   * striking surface.
   */
  export interface IShin {
    /** The variant's tag. */
    type: "shin";
    /** The shin. */
    side: AutoMovieHumanSide;
    /** The share from the knee (0) to the ankle (1); 0.7 when absent. */
    at?: number;
  }

  /** The back between the shoulder blades. */
  export interface IBack {
    /** The variant's tag. */
    type: "back";
  }

  /** The front of the chest over the sternum, +Y outward. */
  export interface IChest {
    /** The variant's tag. */
    type: "chest";
  }

  /** A point of a prop the person holds. */
  export interface IHeld {
    /** The variant's tag. */
    type: "held";
    /** The held prop. */
    prop: string;
    /** The prop's site (a tool's face, a wear socket); its origin when absent. */
    site?: string;
    /**
     * The held prop's line that the goal aligns with the target's +Z (a
     * tool's shaft from grip to head), leaving the turn about it to the
     * goal's freedom; the target's whole frame applies when absent.
     */
    axis?: IAxis;
  }

  /** A line through a held prop, from one of its sites to another. */
  export interface IAxis {
    /** The site the line starts at (a tool's grip). */
    from: string;
    /** The site the line points to (a tool's head). */
    to: string;
  }

  /**
   * A point of a prop the person wears: a glove's pocket, a shield strapped
   * to the forearm, a helmet's brow. It moves with the segment that wears it,
   * by the prop's wear offset, so the command that places it moves that
   * segment instead (the hand for a glove, the forearm for a strapped shield).
   * For a prop held in the hand, use `IHeld`.
   */
  export interface IWorn {
    /** The variant's tag. */
    type: "worn";
    /** The worn prop. */
    prop: string;
    /** The prop's site (a glove's pocket, a shield's boss); its origin when absent. */
    site?: string;
  }
}
