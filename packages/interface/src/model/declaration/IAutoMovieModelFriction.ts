import type { AutoMovieModelMaterial } from "./AutoMovieModelMaterial";

/**
 * The measured friction of one part against one material, in the condition the
 * part is in, such as a wet or a polished floor.
 */
export interface IAutoMovieModelFriction {
  /** The material that touches the part. */
  readonly against: AutoMovieModelMaterial;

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
