import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/**
 * A world point, compiled actor root or bone, or named world landmark used by
 * geometry queries.
 */
export type IAutoMovieGeometrySelector =
  | IAutoMovieGeometrySelector.IPoint
  | IAutoMovieGeometrySelector.IActor
  | IAutoMovieGeometrySelector.ILandmark;

/** Named shapes of `IAutoMovieGeometrySelector`. */
export namespace IAutoMovieGeometrySelector {
  /** The `kind: "point"` variant of `IAutoMovieGeometrySelector`. */
  export interface IPoint {
    /** Explicit world-space point. */
    kind: "point";

    /** Position in meters. */
    position: IAutoMovieVector3;
  }

  /** The `kind: "actor"` variant of `IAutoMovieGeometrySelector`. */
  export interface IActor {
    /** Named actor root or bone. */
    kind: "actor";

    /** Actor id. */
    actor: string;

    /** Existing bone id; omission selects the sampled actor root. */
    bone?: string;
  }

  /** The `kind: "landmark"` variant of `IAutoMovieGeometrySelector`. */
  export interface ILandmark {
    /** Named world landmark. */
    kind: "landmark";

    /** Landmark id. */
    landmark: string;
  }
}
