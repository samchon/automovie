/**
 * One-time sparse evaluation table for a multi-level Catmull-Clark cage.
 *
 * The table fixes the refined topology, the cage-to-vertex sparse weights and
 * the face-varying UV layout; a later edit moves only cage positions and
 * multiplies by this table. Positions use local metres. Compilation follows
 * Catmull and Clark (1978), DeRose, Kass and Truong (1998), and Pixar
 * OpenSubdiv `Sdc::Crease` (`opensubdiv/sdc/crease.h`) /
 * `Far::StencilTableFactory::Create`
 * (`opensubdiv/far/stencilTableFactory.cpp`).
 */
export interface IAutoMovieSubdivisionStencilTable {
  /** Number of cage vertices. */
  readonly cageVertexCount: number;

  /** Number of vertices in the final refined level. */
  readonly refinedVertexCount: number;

  /** Number of Catmull-Clark refinement steps compiled into the table. */
  readonly levels: number;

  /**
   * Whether `weights` maps cage positions to Catmull-Clark limit positions
   * (`true`) or to the final refined control positions (`false`).
   */
  readonly projectToLimit: boolean;

  /** Refined quads, four vertex indices per quad, in emit order. */
  readonly quads: Int32Array;

  /** Triangulated refined quads, six vertex indices per quad, split 0-1-2, 0-2-3. */
  readonly triangles: Int32Array;

  /**
   * CSR row starts for refined positions, `refinedVertexCount + 1` entries.
   * Row `i` terms multiply cage positions to produce refined vertex `i`.
   */
  readonly offsets: Int32Array;

  /** Cage vertex index of each CSR term. */
  readonly indices: Int32Array;

  /** Weight of each CSR term. */
  readonly weights: Float64Array;

  /**
   * Refined vertex indices of each authored semantic cage loop in loop order.
   * Each subdivision step inserts the edge midpoint between successive loop
   * vertices, so names survive at the final topology.
   */
  readonly semanticLoops: Readonly<Record<string, Int32Array>>;

  /**
   * Refined quad indices by semantic cage face tag, propagated from their
   * cage patch faces; omitted when no face tags were passed.
   */
  readonly semanticFaces?: Readonly<Record<string, Int32Array>>;

  /**
   * Face-varying UV values as packed `[u, v, ...]` pairs after refinement, with
   * chart boundaries pinned; `null` when the cage has no UVs.
   */
  readonly uvs: Float64Array | null;

  /**
   * Four UV indices per refined quad corner, aligned with `quads`; `null` when
   * the cage has no UVs.
   */
  readonly uvFaces: Int32Array | null;
}
