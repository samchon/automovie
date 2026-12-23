import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";

/**
 * Per-vertex binding to the owning model's own rigid parts: which parts
 * influence each vertex and by how much. A model with no humanoid skeleton,
 * such as a quadruped drawn over its links' bars, deforms one continuous mesh
 * this way as those parts move.
 *
 * A vertex follows `Σ w·(P_j(t)·B_j⁻¹)` applied to its rest position, where
 * `P_j` is joint part `j`'s current model-space placement and `B_j` its stored
 * bind. An `entityPose` read supplies posed parts in rest order and keeps
 * their binds unchanged. A joint part's static scale cancels in
 * `P_j(t)·B_j⁻¹`. Each such transform is rigid, though their weighted
 * matrix sum can deform the surface. The mesh itself rides no link body.
 * Apply the separate world placement once after posing.
 *
 * Both influence arrays are grouped in fours per vertex (glTF's
 * four-influences convention): vertex `i` is influenced by
 * `boneIndices[4i .. 4i+3]` with normalized `weights[4i .. 4i+3]`, as in
 * {@link IAutoMovieMeshSkin}.
 *
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin replaces this type.
 */
export interface IAutoMovieMeshPartSkin {
  /**
   * Ids of the owning model's parts a vertex may be bound to, unique. Each is a
   * rigid part other than the one this mesh belongs to.
   */
  joints: string[];

  /**
   * Each joint part's model-space placement at rest, aligned with `joints`:
   * its `transform` for a part on the model root, its bone's rest placement
   * times its `transform` for a part on a bone. The producer writes it at rest,
   * and posing carries it unchanged.
   */
  binds: IAutoMovieTransform[];

  /** Per-vertex part indices into `joints`, grouped in fours. A prepared or decoded skin may carry a `Uint16Array` view. */
  boneIndices: number[] | Uint16Array;

  /**
   * Finite per-vertex weights in `[0,1]`, grouped in fours, each vertex's four
   * summing to one within `2e-7` for each nonzero weight. A prepared or decoded
   * skin may carry a quantized `Float32Array` view.
   */
  weights: number[] | Float32Array;

  /**
   * How a vertex blends its joints' transforms; omission means `"linear"`.
   * The methods are {@link IAutoMovieMeshSkin.method}'s.
   */
  method?: "linear" | "dual-quaternion";
}
