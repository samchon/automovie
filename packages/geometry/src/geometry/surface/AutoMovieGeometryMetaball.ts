import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieMetaball,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareMetaball } from "../../internal/metaball/prepareMetaball";

/** Sample and polygonize a compact cubic density field in metres. */
export namespace AutoMovieGeometryMetaball {
  /**
   * Snapshot one part and index its support boxes.
   *
   * The hierarchy visits overlapping supports in a fixed order. A query
   * inside every support costs linear time in the number of balls.
   *
   * @param model Editable version-one coefficients.
   * @returns A reader independent of subsequent edits.
   * @throws RangeError for blank or duplicate keys, nonpositive coefficients
   *   or overflow in the support, density or gradient bounds.
   */
  export function prepare(model: IAutoMovieMetaball): IPrepared {
    return prepareMetaball(model);
  }

  /** Queries over one fixed set of coefficients. */
  export interface IPrepared {
    /** Evaluate density alone without differentiating the kernels. */
    density(point: Readonly<AutoMovieVector3Tuple>): number;

    /** Evaluate a finite local point in metres. */
    sample(point: Readonly<AutoMovieVector3Tuple>): ISample;

    /**
     * Extract an indexed approximation with analytic vertex normals.
     *
     * A failure can retain an inspectable mesh when coverage is uncertain.
     * Sampling cannot certify the topology of the continuous level set.
     */
    extract(
      options: IOptions,
    ): IAutoMovieResult<IAutoMovieMesh, IError, IAutoMovieMesh | null>;
  }

  /** Density and its first derivative in the part's frame. */
  export interface ISample {
    /** Dimensionless. Values greater than one are inside. */
    density: number;
    /** Density change per metre. */
    gradient: AutoMovieVector3Tuple;
    /** Normalized negative gradient, null at a stationary point. */
    normal: AutoMovieVector3Tuple | null;
    /** A stationary sample on the boundary has no unique normal. */
    stationaryThreshold: boolean;
  }

  /** Extraction limits apply to one call. Counts and bytes are integer ceilings. */
  export interface IOptions {
    /**
     * Positive lattice step in metres.
     *
     * @exclusiveMinimum 0
     */
    spacing: number;
    /** Maximum candidate lattice cells, default 8 million. */
    maxCells?: number;
    /** Point and box queries combined, default 16 million. */
    maxEvaluations?: number;
    /** Unique indexed vertices, default 250,000. */
    maxVertices?: number;
    /** Faces after endpoint deduplication, default 500,000. */
    maxTriangles?: number;
    /** Estimated storage including inspection, default 512 MiB. */
    maxBytes?: number;
  }

  /** Failure category for callers choosing between a finer grid and a larger budget. */
  export interface IError extends IAutoMovieGeometryError {
    /** Reason the requested mesh could not be delivered. */
    type: "budget" | "unresolved" | "singular" | "invalid-mesh" | "empty";
    /** Description of the limiting condition. */
    message: string;
  }
}
