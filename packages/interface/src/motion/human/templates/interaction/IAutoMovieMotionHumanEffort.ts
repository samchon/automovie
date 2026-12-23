/**
 * Authored Laban qualities. A numeric response needs a supported mapping.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanEffort {
  /** Named intent. A name alone cannot establish a physical value. */
  export type Action =
    | "punch"
    | "dab"
    | "press"
    | "glide"
    | "slash"
    | "flick"
    | "wring"
    | "float";

  /** Unspecified factors are neutral. */
  export interface IEffort {
    /**
     * Light to strong.
     *
     * @minimum -1
     * @maximum 1
     */
    weight?: number;

    /**
     * Sustained to sudden.
     *
     * @minimum -1
     * @maximum 1
     */
    time?: number;

    /**
     * Indirect to direct.
     *
     * @minimum -1
     * @maximum 1
     */
    space?: number;

    /**
     * Free to bound.
     *
     * @minimum -1
     * @maximum 1
     */
    flow?: number;
  }

  /** Compiler outputs for an admitted response. Fixed physical spans stay fixed. */
  export interface IModifiers {
    /** Duration multiplier. */
    tempo: number;

    /** Free-space amplitude multiplier. */
    extent: number;

    /** Step length multiplier. */
    step: number;

    /** Arm swing multiplier. */
    swing: number;

    /** Outward elbow displacement in upper-arm lengths. */
    elbow: number;

    /** Lateral path deviation as a share of path length. */
    curvature: number;
  }
}
