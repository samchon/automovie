/**
 * Per-vertex binding to the owning model's own rigid parts: which parts
 * influence each vertex and by how much. A model with no humanoid skeleton,
 * such as a quadruped drawn over its links' bars, deforms one continuous mesh
 * this way as those parts move.
 *
 * A vertex follows `Σ w·(P_j(t)·P_j(rest)⁻¹)` applied to its rest position,
 * where `P_j` is joint part `j`'s model-space transform. The bind is therefore
 * each joint part's rest placement, its `transform` relative to the model root
 * (or its bone), and no bind matrices are stored. A joint part's static scale
 * cancels in the product, so every blended transform is rigid.
 *
 * Both arrays are grouped in fours per vertex (glTF's four-influences
 * convention): vertex `i` is influenced by `boneIndices[4i .. 4i+3]` with
 * normalized `weights[4i .. 4i+3]`, as in {@link IAutoMovieMeshSkin}.
 */
export interface IAutoMovieMeshPartSkin {
  /**
   * Ids of the owning model's parts a vertex may be bound to, unique. Each is a
   * rigid part other than the one this mesh belongs to.
   */
  joints: string[];

  /** Per-vertex part indices into `joints`, grouped in fours. */
  boneIndices: number[];

  /**
   * Finite per-vertex weights in `[0,1]`, grouped in fours, each vertex's four
   * summing to one within `1e-6`.
   */
  weights: number[];

  /**
   * How a vertex blends its joints' transforms; omission means `"linear"`.
   * The methods are {@link IAutoMovieMeshSkin.method}'s.
   */
  method?: "linear" | "dual-quaternion";
}
