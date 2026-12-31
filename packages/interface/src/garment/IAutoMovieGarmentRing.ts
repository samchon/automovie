import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * A part of a wearer that cloth goes round: a trunk, a limb, a neck, a tail, the leg of a table.
 *
 * The wearer states it on its surface, so any body and any thing can be dressed. A point of the
 * surface belongs to the ring whose `line` is nearest, each distance taken as a share of the mean
 * distance from `points` to that line. So a thin arm beside a wide chest keeps its own side.
 */
export interface IAutoMovieGarmentRing {
  /**
   * The closed curve around the part, in the frame of the wearer's surface, in order. The last
   * point joins the first.
   *
   * @minItems 3
   */
  readonly points: readonly IAutoMovieVector3[];

  /**
   * The middle of the part, from one end to the other. It goes on to both sides of the ring as far
   * as cloth may reach. A level is a length along it, counted from its place nearest to the ring,
   * positive toward its last point.
   *
   * @minItems 2
   */
  readonly line: readonly IAutoMovieVector3[];

  /**
   * Zero-based triangle ordinals in the wearer's original index array
   * that may carry a panel placed around this ring. Omission leaves
   * attachment unrestricted. An empty list declares missing support.
   */
  readonly faces?: readonly number[];

  /** Direction from the line toward which the front of a piece lies. No curve tells it. */
  readonly front: IAutoMovieVector3;
}
