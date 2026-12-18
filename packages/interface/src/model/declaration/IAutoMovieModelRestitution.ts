import type { AutoMovieModelMaterial } from "./AutoMovieModelMaterial";

/**
 * Measured normal restitution of one specimen against one massive surface at one
 * speed. Compare a contact with the specimen before applying it.
 */
export interface IAutoMovieModelRestitution {
  /** The striking specimen's material. */
  readonly material: AutoMovieModelMaterial;

  /** The stationary massive surface's material. */
  readonly against: AutoMovieModelMaterial;

  /** Normal approach speed, metres per second. */
  readonly speed: number;

  /** Smallest and largest measured ratio of separation to approach speed. */
  readonly range: readonly [number, number];

  /** What was tested. */
  readonly specimen: string;

  /** Publication, table and link. */
  readonly source: string;
}
