/** One least shoulder for every arc of the family. */
export interface IAutoMovieHumanConicSectionUniformLeast {
  /** Discriminator of a uniform bound. */
  type: "uniform";

  /**
   * Least shoulder of every arc.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  shoulder: number;

  /** Absent: a uniform bound has one shoulder. */
  shoulders?: never;
}
