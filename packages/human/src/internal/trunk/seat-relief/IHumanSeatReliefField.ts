/**
 * How MakeHuman's buttocks target moves one body's skin: how far behind its
 * flattest self the back and the front stand along level lines running front
 * to back, by level and place to the side.
 */
export interface IHumanSeatReliefField {
  /** Levels, increasing shares of crotch to cervicale; below the crotch they are negative. */
  readonly levels: readonly number[];

  /** Places to the side of the median plane, increasing shares of the half breadth at the buttock point. */
  readonly places: readonly number[];

  /** The back's setback per stature, a row of places for each level. */
  readonly back: readonly (readonly number[])[];

  /** The front's setback per stature, a row of places for each level. */
  readonly front: readonly (readonly number[])[];
}
