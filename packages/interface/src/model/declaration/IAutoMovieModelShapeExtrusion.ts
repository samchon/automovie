import type { IAutoMoviePlanarRegionExtrusion } from "../../geometry/primitive/IAutoMoviePlanarRegionExtrusion";

/**
 * A flat outline with optional holes, given a thickness along local Z and
 * centred on it: a board, a bracket, a wall with a window.
 *
 * A convex outline without holes is one solid. Any other outline is split into
 * convex cells, so mass and colliders keep its recesses and holes open.
 */
export interface IAutoMovieModelShapeExtrusion extends IAutoMoviePlanarRegionExtrusion {
  /** Discriminator. */
  type: "extrusion";
}
