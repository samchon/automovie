/**
 * The common centre of mass of some bodies, with world axes.
 *
 * It moves with every link and with the mass of everything that relations let
 * these bodies carry.
 */
export interface IAutoMovieFrameMass {
  /** The variant. */
  readonly type: "mass";

  /**
   * Bodies whose masses count, each once.
   *
   * @minItems 1
   */
  readonly bodies: readonly string[];
}
