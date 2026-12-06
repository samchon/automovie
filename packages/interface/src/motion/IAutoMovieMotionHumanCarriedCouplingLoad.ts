/** The lean a carry's bearer takes under the borne load. */
export namespace IAutoMovieMotionHumanCarriedCouplingLoad {
  /**
   * The tip of a bearer standing still in the coupling's stance that brings its
   * own centre and its share of the borne centre, the borne body riding it,
   * over the midpoint of its feet, as degrees forward (`pitch`) and toward the
   * bearer's right (`roll`).
   */
  export interface ILeanResult {
    /** Forward root inclination in degrees. */
    pitch: number;
    /** Sideways root inclination in degrees. */
    roll: number;
  }
}
