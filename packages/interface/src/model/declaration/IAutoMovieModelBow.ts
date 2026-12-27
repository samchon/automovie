import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";

/**
 * The way from the point before it to the point after it, bent into a parabola: a rope
 * that sags between two posts, a pole that hangs over a hand, the round foot of a sail.
 *
 * It stands among the points of an outline or a path, between two of them that lie
 * apart. In a closed one the last way leads back to the first point. In a `path` the
 * way keeps its evenly changing Z.
 */
export interface IAutoMovieModelBow {
  /**
   * How far the middle of the way stands off the straight line between the two points,
   * metres along X and Y.
   *
   * What sags hangs along `-Y`, also between points of different heights.
   */
  bow: IAutoMovieVector2;

  /**
   * Straight edges the way is drawn with. Absent, the fewest that stay within a
   * millimetre of it and turn at most 20 degrees from one to the next.
   *
   * @type uint32
   * @minimum 1
   */
  segments?: number;
}
