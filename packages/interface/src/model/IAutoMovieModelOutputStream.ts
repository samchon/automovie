/**
 * A stream that leaves a part and falls, in cubic metres each second, 0 at rest.
 *
 * It begins at the origin of the part, along the part's own Y axis, and has the material
 * of the part. The part itself is not drawn, so its shape may be a small stand-in.
 */
export interface IAutoMovieModelOutputStream {
  /** The variant. */
  type: "stream";

  /** Id of the part. */
  part: string;

  /**
   * Speed at which it leaves, metres per second.
   *
   * @minimum 0
   */
  speed: number;

  /**
   * How far below its begin it ends, metres, such as the way down to the cup.
   *
   * @exclusiveMinimum 0
   */
  falls: number;
}
