/**
 * One drill regulation's marching times and pace: the
 * steps a minute of each named time and the length of the step, so the era of a
 * film's drill is a row a march names, not a law.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanDrillRegulation {
  /** Steps a minute, by the regulation's name of each time. */
  times: Readonly<Record<string, number>>;

  /** The step, metres, at the reference hip height of 0.93 m. */
  pace: number;
}

/** The drill regulations a march names. */
export namespace IAutoMovieMotionHumanDrillRegulation {
  /** The regulations. */
  export type Name = "british1792" | "french1791" | "us2021";
}
