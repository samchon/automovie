import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

/** Generated head as the solid that hair stays outside, figure metres. */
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
   * Distance from the upright line through the centre to the skin, level.
   *
   * @param height Height over the centre, metres.
   * @param azimuth Turn from forward to the right, radians.
   * @returns Null where no skin stands at that height.
   */
  readonly girth: (height: number, azimuth: number) => number | null;
}
