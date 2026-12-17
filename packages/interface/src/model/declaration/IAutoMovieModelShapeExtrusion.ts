import type { IAutoMovieModelOutlinePoint } from "./IAutoMovieModelOutlinePoint";

/**
 * A flat outline with optional holes, given a thickness along local Z and
 * centred on it: a board, a bracket, a wall with a window.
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
   * Thickness along local Z, metres.
   *
   * @exclusiveMinimum 0
   */
  depth: number;
}
