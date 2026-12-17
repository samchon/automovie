import type { IAutoMovieHumanHandFingerPosture } from "../rig/IAutoMovieHumanHandFingerPosture";

/**
 * Arm and hand priors: the bind's axes, digit proportions and the hand of a
 * person without hand measures.
 *
 * The interface package owns these declarations; AutoMovieHumanArmPrior in
 * Human supplies their runtime values.
 */
export namespace IAutoMovieHumanArmPrior {
  /** The arm's two straight bones in the half-body frame. */
  export interface IArm {
    /** Unit direction of the upper arm. */
    upper: readonly number[];

    /** Unit direction of the forearm. */
    lower: readonly number[];
  }

  /** The hand. */
  export interface IHandPrior {
    /**
     * Each finger's PIP and DIP joints from its web as shares of its web-to-tip
     * length, index to little (Buryanov and Kotiuk 2010 Table III).
     */
    joints: readonly (readonly number[])[];

    /**
     * Each finger's external length from its web to its tip over the middle
     * finger's, index to little: Buryanov and Kotiuk 2010, the tip and distal
     * phalanx of Table I over their Table III share. It shares the joint
     * shares' web datum; Greiner 1991 starts at the palmar flexion crease.
     */
    external: readonly number[];

    /**
     * The thumb's proximal phalanx as a share of its MCP-to-tip length
     * (Buryanov and Kotiuk 2010 Table I).
     */
    thumbProximal: number;

    /**
     * Direction from the wrist to the thumb's base along, across and through
     * the palm. Only the ratio of the components counts.
     */
    metacarpal: readonly [number, number, number];

    /** The bind's finger posture. */
    posture: IAutoMovieHumanHandFingerPosture;

    /** Unit axis along the hand, left side. */
    along: readonly [number, number, number];

    /** Unit axis across the palm. */
    across: readonly [number, number, number];

    /** Unit axis through the palm. */
    through: readonly [number, number, number];
  }

  /**
   * Hand inputs of a person without measures: lines in `[1, stature, hand
   * tape]`.
   */
  export interface IExpected {
    /** Hand length. */
    length: readonly number[];

    /** Palm length. */
    palm: readonly number[];

    /** Hand breadth. */
    breadth: readonly number[];

    /** Thumb length. */
    thumb: readonly number[];
  }

  /** The prior. */
  export interface IPrior {
    /** Arm. */
    arm: IArm;

    /** Hand. */
    hand: IHandPrior;

    /** Hand inputs when none are given. */
    expected: IExpected;
  }
}
