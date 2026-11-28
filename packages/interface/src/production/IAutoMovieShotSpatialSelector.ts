import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/**
 * A world-space spatial operand resolved from one current compiled shot or its
 * production world.
 */
export type IAutoMovieShotSpatialSelector =
  | IAutoMovieShotSpatialSelector.INode
  | IAutoMovieShotSpatialSelector.IFormation
  | IAutoMovieShotSpatialSelector.ILandmark
  | IAutoMovieShotSpatialSelector.IPoint;

/** Named shapes of `IAutoMovieShotSpatialSelector`. */
export namespace IAutoMovieShotSpatialSelector {
  /** The `kind: "node"` variant of `IAutoMovieShotSpatialSelector`. */
  export interface INode {
    /** One compiled scene node. */
    kind: "node";

    /** Exact scene-node id. */
    id: string;
  }

  /** The `kind: "formation"` variant of `IAutoMovieShotSpatialSelector`. */
  export interface IFormation {
    /**
     * Stored formation position centroid under whole-unit motion, without
     * recomputing reform layouts or member exceptions.
     */
    kind: "formation";

    /** Exact formation design id. */
    id: string;
  }

  /** The `kind: "landmark"` variant of `IAutoMovieShotSpatialSelector`. */
  export interface ILandmark {
    /** One named production-world landmark. */
    kind: "landmark";

    /** Exact landmark id. */
    id: string;
  }

  /** The `kind: "point"` variant of `IAutoMovieShotSpatialSelector`. */
  export interface IPoint {
    /** One literal world-space point. */
    kind: "point";

    /** Exact point in meters. */
    position: IAutoMovieVector3;
  }
}
