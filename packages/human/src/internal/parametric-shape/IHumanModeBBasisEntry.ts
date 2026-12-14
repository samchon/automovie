import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * One shape basis component `B_k` defined on a fixed master topology (#5154).
 *
 * Follows the Anny (`naver/anny` `8f35dc2`, `rigged_model.py`) and MakeHuman /
 * MPFB2 (`d9648f3`, `targetservice.py`) fixed-topology blendshape contract:
 * each component stores per-vertex rest displacement deltas in metres (sparse
 * when `indices !== null`, dense across all vertices when `indices === null`)
 * and optional linear joint/segment origin offsets `ΔJ_k` in millimetres.
 */
export interface IHumanModeBBasisEntry {
  /** Unique slider or orthogonal component name. */
  readonly name: string;

  /**
   * Ascending master vertex indices moved by this component, or null when
   * `deltas` covers every master vertex densely in vertex order.
   */
  readonly indices: Uint32Array | null;

  /**
   * Packed `[dx, dy, dz, ...]` vertex displacement deltas in metres per unit
   * weight, aligned with `indices` when sparse or with `[0 .. vertexCount)`
   * when dense.
   */
  readonly deltas: Float32Array;

  /**
   * Optional per-segment or per-bone linear rest-origin offsets per unit
   * weight, in millimetres in the figure frame, keyed by segment or bone name.
   */
  readonly jointDeltas?: ReadonlyMap<string, AutoMovieVector3Tuple>;
}
