/**
 * An implement that lengthens a throwing arm, and a spin chosen by the act.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanThrowObjectLever {
  /**
   * The spin a thrown prop takes from the turning arm, at the nearest whole
   * number of half turns over the flight to the target, at least one, so a knife
   * arrives point first.
   */
  export interface ITurns {
    /** Turns chosen by the act. */
    kind: "turns";
  }

  /** An implement held in the throwing hand. */
  export interface IImplement {
    /**
     * The implement's subject id, held in the throwing hand at the throw's
     * entry.
     */
    prop: string;

    /** The affordance the thrown prop rides: an atlatl's spur, a sling's pouch. */
    point: string;
  }
}
