import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";

/**
 * What the body's shape shows in a stance, whatever joint angles give it.
 *
 * State the outcome where an angle would depend on the body or on the surface.
 * The compiler finds the angles together with the contacts and the balance.
 *
 * @example
 *   // A plank: one line from feet to shoulders, over plumb arms.
 *   const shape: readonly IAutoMovieMotionHumanSupportShape[] = [
 *     { type: "straight" },
 *     { type: "plumb", side: "left" },
 *     { type: "plumb", side: "right" },
 *   ];
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type IAutoMovieMotionHumanSupportShape =
  | IAutoMovieMotionHumanSupportShape.IStraight
  | IAutoMovieMotionHumanSupportShape.IPlumb
  | IAutoMovieMotionHumanSupportShape.ITrunk;

/** The variants of {@link IAutoMovieMotionHumanSupportShape}. */
export namespace IAutoMovieMotionHumanSupportShape {
  /**
   * The hip and the knee lie on the line from the ankle to the shoulder.
   */
  export interface IStraight {
    /** The variant. */
    type: "straight";

    /** The side whose joints lie in line; both when absent. */
    side?: AutoMovieHumanSide;
  }

  /** The wrist lies straight below the shoulder. */
  export interface IPlumb {
    /** The variant. */
    type: "plumb";

    /** The arm's side. */
    side: AutoMovieHumanSide;
  }

  /** The line from the middle of the hips to the base of the neck has a slope. */
  export interface ITrunk {
    /** The variant. */
    type: "trunk";

    /**
     * The line's angle above the horizontal, degrees; negative with the neck
     * below the hips.
     *
     * @minimum -90
     * @maximum 90
     */
    elevation: number;
  }
}
