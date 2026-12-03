/**
 * Quantities with a direction at places, such as a contact force, each drawn
 * as a shaft from its origin with a head at the origin plus its vector.
 */
export interface IAutoMovieMarkArrows {
  /** Discriminant. */
  type: "arrows";

  /** Flat xyz in metres, one triple per arrow: where it starts. */
  origins: number[];

  /** Flat xyz in metres, one triple per arrow: from its origin to its tip. */
  vectors: number[];
}
