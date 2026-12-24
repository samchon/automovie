import type { IAutoMovieBicubicAtlasTessellation64 } from "../geometry/mesh/IAutoMovieBicubicAtlasTessellation64";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * A deterministic atlas of complete bicubic Bernstein patches.
 *
 * Shared coefficient indices, not coordinate equality, declare shared corners
 * and complete cubic edges; reversing an edge reverses its four indices.
 * Optional `boundaryBindings` construct an edge from one saved cubic interval
 * before derivative bounds and tessellation. This recipe supplies a field, not
 * its observations or source mesh; parameter continuity, injectivity and source
 * fidelity are separate qualifications. Resource exhaustion keeps an explicit
 * partial realization.
 */
export interface IAutoMovieBicubicAtlasGeometry {
  /** Geometry recipe discriminator. */
  type: "bicubic-atlas";

  /**
   * Nonempty physical identity domain; coefficient indices are local to this
   * atlas.
   *
   * @minLength 1
   */
  topologyDomain: string;

  /**
   * Bernstein coefficient positions in model metres, finite, with finite
   * millimetre conversions.
   */
  controls: IAutoMovieVector3[];

  /**
   * Unique patch ids and sixteen coefficient indices, `u` varying fastest
   * within each `v` row.
   */
  patches: IAutoMovieBicubicAtlasGeometry.IPatch[];

  /**
   * Source-free cubic position owners; each interval uses this complete
   * canonical net.
   */
  boundaryAuthorities?: IAutoMovieBicubicAtlasTessellation64.IBoundaryAuthority[];

  /**
   * Explicit edge constructions from an oriented canonical interval; normal
   * fans stay independent.
   */
  boundaryBindings?: IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding[];

  /**
   * Positive field-to-triangle approximation request in metres; finite, with a
   * finite millimetre conversion.
   *
   * @exclusiveMinimum 0
   */
  tolerance: number;

  /**
   * Positive safe integer adaptive-cell budget shared by all patches.
   *
   * @exclusiveMinimum 0
   * @type int64
   * @maximum 9007199254740991
   */
  maxCells: number;

  /**
   * At cell exhaustion, retain each finite current leaf with an unqualified
   * approximation estimate, or omit it. Omitted means the strict policy.
   */
  cellBudgetPolicy?: "retain-coarse" | "omit-unresolved";

  /**
   * Safe-integer emitted-vertex budget of at least three; exhaustion preserves
   * earlier complete chunks.
   *
   * @minimum 3
   * @maximum 9007199254740991
   * @multipleOf 1
   */
  maxVertices: number;

  /**
   * Optional observation-fit status. An invalid measured residual yields a
   * diagnostic while structurally valid patches stay displayable.
   */
  sourceFit?: IAutoMovieBicubicAtlasGeometry.ISourceFit;
}

/** Authored atlas patch and source qualification values. */
export namespace IAutoMovieBicubicAtlasGeometry {
  /** One authored bicubic patch and its original control ordinals. */
  export interface IPatch {
    /**
     * Unique nonempty patch identity within this atlas.
     *
     * @minLength 1
     */
    id: string;

    /** Sixteen safe control ordinals, with U varying fastest in each V row. */
    controlIds: number[];
  }

  /** Independent producer qualification of the earlier source fit. */
  export interface ISourceFit {
    /**
     * `true` only when the producer's declared sample and numerical checks
     * passed.
     */
    qualified: boolean;
    /**
     * Largest finite observation residual in metres, or `null` if none was
     * measured.
     */
    maximumResidual: number | null;
    /**
     * Patch ids whose source fit remains unqualified, independent of structural
     * validity.
     */
    unqualifiedPatches: string[];
    /** Source-free numerical, registration and observation-coverage limitations. */
    diagnostics: string[];
  }
}
