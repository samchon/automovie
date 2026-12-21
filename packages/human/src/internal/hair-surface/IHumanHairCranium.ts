import type { AutoMovieVector3Tuple, IAutoMovieMesh } from "@automovie/interface";

/** Generated head as the solid that draped guides stay outside, figure metres. */
export interface IHumanHairCranium {
  /** Indexed rest skin including the ears, absent on analytic heads. */
  readonly surface?: IAutoMovieMesh;

  /** Middle of the head at eye height. */
  readonly centre: AutoMovieVector3Tuple;

  /** Half breadth from side to side at eye height. */
  readonly breadth: number;

  /** Half depth from front to back at eye height. */
  readonly depth: number;

  /** Height of the vertex above the centre. */
  readonly height: number;

  /** Height of the neck's base joint in the figure, where the shoulders start. */
  readonly neck: number;

  /**
   * Distance from the centre to the skin along a unit direction.
   *
   * @returns Null where the ray leaves the head through the open neck.
   */
  readonly radius: (direction: AutoMovieVector3Tuple) => number | null;

  /**
   * Find where a step enters the skin.
   *
   * @returns Null for a clear step, or the point of the skin straight outward
   *   from the entry, away from the centre.
   */
  readonly obstruct: (
    from: AutoMovieVector3Tuple,
    to: AutoMovieVector3Tuple,
  ) => AutoMovieVector3Tuple | null;
}
