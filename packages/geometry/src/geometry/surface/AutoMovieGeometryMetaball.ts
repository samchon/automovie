import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieMetaball,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IMetaballFrontier } from "../../internal/metaball/IMetaballFrontier";
import { prepareMetaball } from "../../internal/metaball/prepareMetaball";

/** Sample and polygonize a compact cubic density field in metres. */
export namespace AutoMovieGeometryMetaball {
  /**
   * Snapshot one part and index its support boxes.
   *
   * The hierarchy visits overlapping supports in a fixed order. A query
   * inside every support costs linear time in the number of balls.
   *
   * Compatible unbounded extractions revisit tiles around the changed
   * support boxes and retain the other tiles with their findings. Vertices
   * are matched and the mesh is inspected only beside those tiles, unless
   * the surface reaches farther from the origin than before or some of its
   * vertices touch. The rest is copied, because the caller owns the mesh.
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

  /** Immutable tile-level extraction frontier carried explicitly across prepared snapshots. */
  export type IFrontier = IMetaballFrontier;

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
     * A density tolerance applies to whole faces, including their interiors.
     * An inconclusive bound returns the mesh with an unresolved finding.
     * Sampling cannot certify the topology of the continuous level set.
     */
    extract(
      options: IOptions,
    ): IAutoMovieResult<IAutoMovieMesh, IError, IAutoMovieMesh | null>;

    /**
     * Latest immutable extraction frontier retained by this snapshot, if any.
     * Exposed explicitly so successor preparations reuse unchanged tiles without hidden state.
     */
    readonly frontier?: IFrontier;
  }

  /** Density and its first derivative in the part's frame. */
  export interface ISample {
    /** Dimensionless. Values greater than one are inside. */
    density: number;
    /** Density change per metre. */
    gradient: AutoMovieVector3Tuple;
    /**
     * Normalized negative gradient, null at a stationary point. Near underflow
     * the direction is recovered before rounding the gradient components, so
     * it can remain defined even when the returned gradient rounds to zero.
     */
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
    /**
     * Optional dimensionless bound on |density(point) - 1| over the mesh.
     * Each emitting cell encloses its faces. Its density interval can be
     * wider than their actual range. This does not bound distance in metres.
     *
     * @minimum 0
     */
    maxDensityError?: number;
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
    /**
     * Whether to keep the extraction for later ones after an edit or under
     * another tolerance. False saves the copy where a field is extracted
     * once. A call with any limit keeps nothing.
     *
     * @default true
     */
    retain?: boolean;
  }

  /** Failure category for callers choosing between a finer grid and a larger budget. */
  export interface IError extends IAutoMovieGeometryError {
    /**
     * Reason the requested mesh could not be delivered.
     *
     * `unresolved` includes cells that cannot exclude a closed hollow.
     * A retained mesh in that case can overestimate the enclosed volume.
     */
    type: "budget" | "unresolved" | "singular" | "invalid-mesh" | "empty";
    /** Description of the limiting condition. */
    message: string;
  }
}
