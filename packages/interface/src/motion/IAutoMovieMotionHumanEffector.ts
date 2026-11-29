import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanHand } from "./IAutoMovieMotionHumanHand";

/**
 * A point of a person that makes a contact: a hand surface, a foot point, the
 * head, the pelvis, a knee, an elbow, a forearm, the back, or a point of a prop
 * the person holds.
 *
 * A held prop's point (`IHeld`) is an effector of the person too: a tool's
 * tip on the work, a hat's band onto the crown, a ring's hole onto a finger.
 * The owner that places it moves the holding hand by the inverse of the
 * custody offset, so the prop's point reaches the target while the hand keeps
 * its grip.
 */
export type IAutoMovieMotionHumanEffector =
  | IAutoMovieMotionHumanEffector.IHand
  | IAutoMovieMotionHumanEffector.IFoot
  | IAutoMovieMotionHumanEffector.IHead
  | IAutoMovieMotionHumanEffector.IPelvis
  | IAutoMovieMotionHumanEffector.IKnee
  | IAutoMovieMotionHumanEffector.IElbow
  | IAutoMovieMotionHumanEffector.IForearm
  | IAutoMovieMotionHumanEffector.IBack
  | IAutoMovieMotionHumanEffector.IHeld;

/** The variants of {@link IAutoMovieMotionHumanEffector}. */
export namespace IAutoMovieMotionHumanEffector {
  /** A hand surface. */
  export interface IHand {
    type: "hand";
    /** The hand. */
    side: AutoMovieHumanSide;
    /** The surface; the palm centre when absent. */
    surface?: IAutoMovieMotionHumanHand.Surface;
  }

  /** A foot point. */
  export interface IFoot {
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
    type: "head";
    /** The point; the forehead when absent. */
    point?: "forehead" | "crown" | "mouth" | "chin" | "back";
  }

  /** The pelvis: the seat bones' midpoint or one hip. */
  export interface IPelvis {
    type: "pelvis";
    /** The point; the seat bones when absent. */
    point?: "seat" | "leftHip" | "rightHip";
  }

  /** A knee's front. */
  export interface IKnee {
    type: "knee";
    /** The knee. */
    side: AutoMovieHumanSide;
  }

  /** An elbow's point. */
  export interface IElbow {
    type: "elbow";
    /** The elbow. */
    side: AutoMovieHumanSide;
  }

  /** A forearm's ulnar edge, at a share of the way from elbow to wrist. */
  export interface IForearm {
    type: "forearm";
    /** The forearm. */
    side: AutoMovieHumanSide;
    /** The share from the elbow (0) to the wrist (1); 0.5 when absent. */
    at?: number;
  }

  /** The back between the shoulder blades. */
  export interface IBack {
    type: "back";
  }

  /** A point of a prop the person holds. */
  export interface IHeld {
    type: "held";
    /** The held prop. */
    prop: string;
    /** The prop's site (a tool's face, a wear socket); its origin when absent. */
    site?: string;
  }
}
