/**
 * The measured friction of one part or material against another material, in the
 * condition the part is in, such as a wet or a polished floor.
 */
export interface IAutoMovieModelFriction {
  /** Identifier of the other material. */
  readonly against: string;

  /**
   * Static coefficient.
   *
   * @minimum 0
   */
  readonly static: number;

  /**
   * Kinetic coefficient, at most the static one.
   *
   * @minimum 0
   */
  readonly kinetic: number;

  /** The publication and the conditions it measured. */
  readonly source: string;
}
