import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMaterial } from "../../material/IAutoMovieMaterial";
import type { IAutoMovieModel } from "../../model/IAutoMovieModel";
import type { IAutoMoviePlaneShape } from "../../model/IAutoMoviePlaneShape";
import type { IAutoMoviePrimitiveShape } from "../../model/IAutoMoviePrimitiveShape";
import type { IAutoMovieSceneNode } from "../../scene/IAutoMovieSceneNode";
import type { IAutoMovieWorldBounds } from "./IAutoMovieWorldBounds";

/**
 * One upright primitive solid that stands in the world, with the model and the
 * node that show it.
 *
 * Built by `AutoMovieGeometryWorld.block`. The solid is not turned, so `bounds`
 * is exact.
 */
export interface IAutoMovieWorldBlock {
  /** Stable identity, also the node id and part of the model id. */
  id: string;

  /** Model of one part without a skeleton, to register with the scene. */
  model: IAutoMovieModel;

  /** Node that places the model at the centre of the solid. */
  node: IAutoMovieSceneNode;

  /** Box in the world that the solid fills, in metres. */
  bounds: IAutoMovieWorldBounds;
}

/** Named shapes of `IAutoMovieWorldBlock`. */
export namespace IAutoMovieWorldBlock {
  /** What stands where. */
  export interface IInput {
    /**
     * Stable identity of the solid.
     *
     * @minLength 1
     */
    id: string;

    /** The solid, its axis along world Y. A plane has no height and stands nowhere. */
    shape: Exclude<IAutoMoviePrimitiveShape, IAutoMoviePlaneShape>;

    /** Point in the world below the centre of the solid, at its lowest height, in metres. */
    base: IAutoMovieVector3;

    /** What the solid is made of. */
    material: IAutoMovieMaterial;
  }
}
