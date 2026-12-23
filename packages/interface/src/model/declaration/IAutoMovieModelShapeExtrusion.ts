import type { IAutoMovieModelOutlinePoint } from "./IAutoMovieModelOutlinePoint";

/**
 * A flat outline with optional holes, given a thickness along local Z and
 * centred on it: a board, a bracket, a wall with a window. With `wall` it is the
 * wall along the outline alone: a square pipe, a channel, a housing with a slot.
 *
 * A convex outline without holes is one solid. Any other outline is split into
 * convex cells, so mass and colliders keep its recesses and holes open.
 */
export interface IAutoMovieModelShapeExtrusion {
  /** Discriminator. */
  type: "extrusion";

  /** The outer ring in order round it; its last point joins its first. */
  outer: readonly IAutoMovieModelOutlinePoint[];

  /** Rings of openings through the whole depth, inside `outer` and apart. */
  holes?: readonly (readonly IAutoMovieModelOutlinePoint[])[];

  /**
   * Keeps only a wall within the outline, one thickness everywhere, and leaves the
   * rest open through the whole depth. Every corner of the wall's inner side is
   * sharp where the outline's own rounding is tighter than the thickness.
   * It takes the place of `holes`: the opening is hole `0` for an anchor.
   */
  wall?: IAutoMovieModelShapeExtrusion.IWall;

  /**
   * Thickness along local Z, metres.
   *
   * @exclusiveMinimum 0
   */
  depth: number;
}
export namespace IAutoMovieModelShapeExtrusion {
  /**
   * The wall along an outline.
   *
   * Follows `offset` of build123d, which moves a line by an `amount` toward one
   * side and either closes it with the line itself or leaves it open.
   */
  export interface IWall {
    /**
     * Measured square to the outline, metres.
     *
     * @exclusiveMinimum 0
     */
    thickness: number;

    /**
     * `outer` is a run whose last point does not join its first, and the wall ends
     * there square to the run: a C channel, a case with a mouth. It lies to the left
     * of the run seen with X to the right and Y up, which is inside a run that goes
     * round counter-clockwise. Absent, the outline is a ring and the wall lies
     * inside it.
     */
    open?: true;
  }
}
