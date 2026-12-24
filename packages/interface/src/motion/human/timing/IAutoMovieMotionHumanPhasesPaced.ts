/**
 * A phase that lasts as long as a stated amount takes at a steady pace, such as
 * a bow through its depth.
 *
 * @example
 *   // Go down 30 degrees at the pace of 60 degrees in 1.21 s.
 *   const down = {
 *     type: "paced",
 *     amount: 30,
 *     pace: { amount: 60, seconds: 1.21 },
 *   };
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesPaced {
  /** The variant's tag. */
  type: "paced";

  /**
   * How much the phase covers, in the pace's unit.
   *
   * @minimum 0
   */
  amount: number;

  /** The pace, as it was measured. */
  pace: IAutoMovieMotionHumanPhasesPaced.IPace;
}

/** The pace of {@link IAutoMovieMotionHumanPhasesPaced}. */
export namespace IAutoMovieMotionHumanPhasesPaced {
  /** An amount covered in a time. */
  export interface IPace {
    /**
     * The amount covered, such as degrees or metres.
     *
     * @exclusiveMinimum 0
     */
    amount: number;

    /**
     * The seconds it takes.
     *
     * @exclusiveMinimum 0
     */
    seconds: number;
  }
}
