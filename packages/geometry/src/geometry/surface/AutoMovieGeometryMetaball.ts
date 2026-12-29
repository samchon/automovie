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
   * Ownership & demand: Geometry owns immutable support snapshots and optional
   * caller-retained tile frontiers without module-level caches; passing `previous`
   * reuses unchanged tiles on compatible unbounded extractions.
   * Calculation, accuracy & efficiency: local ball edits only re-traverse tiles
   * meeting old or new changed support boxes plus a two-cell halo, preserving
   * exact triangle winding, normals, topology checks and findings in O(dirty tiles).
   *
   * @param model Editable version-one coefficients.
   * @param previous Optional prior prepared snapshot from which unchanged tile
   *   frontiers may be reused after local edits.
   * @returns A reader independent of subsequent edits.
   * @throws RangeError for blank or duplicate keys, nonpositive coefficients
   *   or overflow in the support, density or gradient bounds.
   */
  export function prepare(
    model: IAutoMovieMetaball,
    previous?: IPrepared,
  ): IPrepared {
    return prepareMetaball(model, previous);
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

  /**
   * The step decides the accuracy. A limit ends the call where the caller
   * states one; without it the grid takes what the step needs. Counts and bytes
   * are integer ceilings.
   */
  export interface IOptions {
    /**
     * Positive lattice step in metres.
     *
     * @exclusiveMinimum 0
     */
    spacing: number;
    /** Most candidate lattice cells. */
    maxCells?: number;
    /** Most point and box queries combined. */
    maxEvaluations?: number;
    /** Most unique indexed vertices. */
    maxVertices?: number;
    /** Most faces after endpoint deduplication. */
    maxTriangles?: number;
    /** Most estimated storage including inspection. */
    maxBytes?: number;
  }

  /** Failure category for callers choosing between a finer grid and a larger budget. */
  export interface IError extends IAutoMovieGeometryError {
    /**
     * Reason the requested mesh could not be delivered.
     *
     * `unresolved` concerns the surface that is reached from outside. A closed hollow within the
     * body is extracted where a lattice point lies in it and otherwise not looked for.
     */
    type: "budget" | "unresolved" | "singular" | "invalid-mesh" | "empty";
    /** Description of the limiting condition. */
    message: string;
  }
}
