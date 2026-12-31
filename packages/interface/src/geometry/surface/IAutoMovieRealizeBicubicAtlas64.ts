import type { IAutoMovieMesh } from "../../model/IAutoMovieMesh";
import type { IAutoMovieBicubicAtlasTessellation64 } from "../mesh/IAutoMovieBicubicAtlasTessellation64";

/** Request and result contracts for Engine bicubic atlas realization. */
export namespace IAutoMovieRealizeBicubicAtlas64 {
  /**
   * Select the optional data that survives atlas realization.
   *
   * Both options default to false. Supplied values must be booleans and are
   * checked before realization. Request triangle parameters to locate the
   * returned corners in their charts. Request patch coefficients to read the
   * bound millimetre grids for patches with retained triangles.
   */
  export interface IOptions {
    /**
     * Retain actual patch-local triangle-corner parameters for downstream
     * surface consumers; omitted allocates none.
     */
    retainTriangleParameters?: boolean;
    /**
     * Retain actual canonically bound grids for construction and field
     * consumers; omitted allocates none.
     */
    retainPatchCoefficients?: boolean;
  }

  /**
   * Return the retained atlas mesh and its processing results.
   *
   * The mesh uses model metres. A resource stop preserves earlier chunks in the
   * result. Domain completion and field-to-triangle approximation are separate
   * outcomes. A complete atlas can retain coarse cells outside the requested
   * approximation. The returned triangle order and its per-corner data persist
   * through vertex compaction.
   */
  export interface IResult {
    /**
     * Caller-owned indexed mesh in model metres; unreferenced render vertices
     * may be compacted after streaming ends while triangle order and physical
     * identities are preserved.
     */
    mesh: IAutoMovieMesh;
    /**
     * Requested [u0,v0,u1,v1,u2,v2] per retained triangle, with patch ownership
     * in `primitiveRanges`. Shared vertices can have different chart
     * coordinates on their incident triangles.
     */
    triangleParameters?: number[];
    /**
     * Requested prepared coefficient grids in mm; only patches with retained
     * triangles are included.
     */
    patchCoefficients?: NonNullable<
      IAutoMovieBicubicAtlasTessellation64.ISummary["patchCoefficients"]
    >;
    /**
     * Whether the retained output covers the generator's patch domain without a
     * budget stop or omitted patch; coarse retention may still be complete.
     */
    complete: boolean;
    /**
     * Whether the result is complete and the error bound of every cell keeps the
     * requested tolerance; independent of source-fit and normal qualifications.
     */
    approximationQualified: boolean;
    /** Ordered messages from admission, retained chunks and the terminal result. */
    diagnostics: string[];
    /**
     * Aggregated work and numerical qualifications from retained chunks, before
     * final removal of unreferenced render vertices.
     */
    counts: IResultCounts;
    /**
     * Patch and parameter-cell ownership of consecutive retained triangles;
     * triangle ordinals remain stable through render-vertex compaction.
     */
    primitiveRanges: IPrimitiveRange[];
  }

  /**
   * Work totals and largest cell error bound across retained atlas chunks, shared
   * by realization and Recovery counts.
   */
  export interface IResultCounts {
    /**
     * Count of retained over-tolerance leaf cells explicitly admitted by the
     * retain-coarse budget policy.
     */
    retainedCoarseCells: number;
    /**
     * Total proposed faces of retained chunks whose published corners are exactly
     * collinear. A face with area is kept, even where that area leaves binary64.
     */
    omittedZeroAreaTriangles: number;
    /**
     * Count of newly emitted vertices with unresolved analytic normals,
     * including any later removed as unreferenced.
     */
    unresolvedVertexNormals: number;
    /**
     * Largest error bound of a represented cell, in millimetres despite metre
     * output geometry. The bound covers the distance between the cell's surface
     * and its faces, with the rounding of the published corners.
     */
    maxErrorBoundMm: number;
  }

  /**
   * Consecutive retained triangles owned by one parameter cell on a patch,
   * shared by realization and Recovery.
   */
  export interface IPrimitiveRange {
    /** ID of the generating atlas patch. */
    patch: string;

    /** Zero-based first triangle ordinal in the returned mesh. */
    firstTriangle: number;

    /** Number of consecutive retained triangles owned by this cell. */
    triangleCount: number;

    /** Lower normalized U bound in the generating patch chart. */
    u0: number;

    /** Upper normalized U bound in the generating patch chart. */
    u1: number;

    /** Lower normalized V bound in the generating patch chart. */
    v0: number;

    /** Upper normalized V bound in the generating patch chart. */
    v1: number;

    /**
     * Upper bound of the distance between the cell's surface and its faces, in
     * millimetres. When coarse retention is selected it can exceed the requested
     * tolerance.
     */
    approximationBoundMm: number;
  }
}
