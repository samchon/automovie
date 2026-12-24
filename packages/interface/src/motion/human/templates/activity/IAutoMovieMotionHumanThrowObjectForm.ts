/**
 * The styles of a one-handed throw.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanThrowObjectForm {
  /**
   * How the object is thrown: the nominal release angle above the horizontal and
   * an elite's seconds from entry to release, both provisional.
   */
  export type Style =
    /** 20 degrees, 0.65 s; a ball or stone thrown far. */
    | "overarm"
    /** 40 degrees, 0.6 s; a lob or a precision throw from below. */
    | "underarm"
    /** 50 degrees, 0.5 s; a gentle toss to a near partner. */
    | "toss"
    /** 18 degrees, 0.3 s; a rugby pass. */
    | "rugby"
    /** 17 degrees, 0.45 s; an American football pass. */
    | "gridironPass"
    /** 22 degrees, 0.24 s; an American football snap. */
    | "gridironSnap"
    /**
     * 2 degrees, 2.13 s at any skill; a softball windmill pitch. The arm swings
     * through one whole circle to an underhand release as the foot opposite it
     * strides 0.89 of the stature forward.
     */
    | "windmill"
    /** -4 degrees, 0.42 s; a cricket bowl, released below the horizontal. */
    | "cricket"
    /** -1 degree, 0.58 s; a ten-pin bowl along the lane. */
    | "bowling";
}
