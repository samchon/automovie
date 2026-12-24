import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A body as a symmetry of its rig shows it.
 *
 * The frame of link `l` at `W` in space becomes the frame of link `links[l]`. A place `p` in
 * link `l` is the place `origins[l]` plus the turned `p` in its image, and is turned over with
 * it when the image is a mirror.
 */
export interface IBodyImage {
  /** Number of the symmetry, or -1 when every part is its own image. */
  readonly symmetry: number;

  /** Number of the image of each link. */
  readonly links: Int32Array;

  /** Number of the image of each coordinate. */
  readonly coordinates: Int32Array;

  /** Factor on the value of each coordinate, 1 or -1. */
  readonly factors: Float64Array;

  /** The turn that stands behind the attitude of the root in its image. */
  readonly back: IAutoMovieQuaternion;

  /** Turn from each link to its image. */
  readonly turns: readonly IAutoMovieQuaternion[];

  /** Origin of each link in its image. It is 0 where both sides have the same lengths. */
  readonly origins: readonly IAutoMovieVector3[];
}
