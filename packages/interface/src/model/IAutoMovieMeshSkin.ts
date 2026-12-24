import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieMeshSkinCorrectives } from "./IAutoMovieMeshSkinCorrectives";
import type { IAutoMovieSkinRollHelper } from "./IAutoMovieSkinRollHelper";

/**
 * What the vertices of a surface follow: which joints influence each vertex and by
 * how much.
 *
 * A joint is a bone, a pivot or a helper of the model's skeleton, or, where the skin
 * has `binds`, a rigid part of the model. Either way a vertex at rest `v` is drawn
 * at `Σ w·(P_j·B_j⁻¹)·v`, with `P_j` the placement of the joint now and `B_j` its
 * placement at rest, both in the frame of the model.
 *
 * Both arrays are grouped in `influences` slots per vertex, 4 by default and
 * otherwise as many as the skin needs, as glTF 2.0 allows any number of
 * `JOINTS_n`/`WEIGHTS_n` and OpenUSD any `elementSize`: vertex
 * `i` is influenced by `boneIndices[s*i .. s*i+s-1]` with normalized
 * `weights[s*i .. s*i+s-1]`, where `s = influences ?? 4`.
 *
 * Rig rest scale is ignored. A helper pose can stretch its own weighted
 * skin along its local axes about the helper origin. This stretch leaves
 * child joints in their rigid frames.
 */
export interface IAutoMovieMeshSkin {
  /**
   * Influences stored per vertex in `boneIndices` and `weights`, a positive
   * integer; omission means `4`. A vertex with fewer fills its other slots
   * with zero weights.
   *
   * @type uint32
   * @minimum 1
   */
  influences?: number;

  /**
   * The joint palette addressed by this mesh's bone indices. Entries name
   * joints or helpers of the skeleton or roll helpers declared in
   * `rollHelpers`. With `binds` they name other rigid parts of the model,
   * each once.
   */
  joints: string[];

  /**
   * The placement at rest of each joint in the frame of the model, aligned with
   * `joints`. With it the joints are the model's own rigid parts, so a surface
   * over the bars of a machine or an animal needs no skeleton; the part of the
   * mesh then rides no bone. Posing moves the parts and keeps their binds. A
   * static scale of a joint cancels.
   *
   * Omitted, the joints are those of the skeleton, whose rest gives their
   * placement. `rollHelpers`, `strain` and `correctives` read a skeleton.
   */
  binds?: IAutoMovieTransform[];

  /**
   * Optional VRM 1.0 roll-constrained helper joints derived from humanoid bones
   * (such as upper-arm, forearm and thigh twist helpers).
   */
  rollHelpers?: IAutoMovieSkinRollHelper[];

  /**
   * Per-vertex bone indices into `joints`, grouped in `influences ?? 4` slots.
   * A prepared or decoded skin may carry a `Uint16Array` view instead.
   */
  boneIndices: number[] | Uint16Array;

  /**
   * Finite per-vertex weights in `[0,1]`, grouped in `influences ?? 4` slots.
   * Admission accepts a sum that misses one by at most `2e-7` for each nonzero
   * weight, the rounding of its storage; viewer construction then normalizes its
   * skin buffer. A prepared or decoded skin
   * may carry a quantized `Float32Array` view instead.
   */
  weights: number[] | Float32Array;

  /**
   * Reconstruct the driven surface, then add expression deltas and resolve contact.
   * Omit to use the uncorrected joint blend.
   */
  strain?: IAutoMovieMeshSkin.IStrain;

  /**
   * Move the rest vertices by the pose through a learned network before the
   * joints blend them. Not with `strain`. Omit for the plain joint blend.
   */
  correctives?: IAutoMovieMeshSkinCorrectives;

  /**
   * How a vertex blends its joints' transforms; omission means `"linear"`.
   *
   * `"linear"` sums weighted joint matrices including each helper's stretch.
   * The sum need not be rigid, so a
   * strongly bent joint collapses and a twisted one pinches.
   * `"dual-quaternion"` first averages the stretched positions in the bind
   * frame, with rigid joints contributing the original position. It then
   * sums the weighted unit dual quaternions and normalizes one rigid transform
   * per vertex, which keeps volume but bulges slightly on a bent joint's
   * outside. Each joint takes the sign nearest that of its parent once for the
   * pose, so the skin turns the shorter way between the two and flips only when
   * a joint passes 180 degrees from its parent.
   *
   * CPU evaluation and the display shader must use the same blend.
   * Dual-quaternion skinning requires a uniform part scale.
   */
  method?: "linear" | "dual-quaternion";
}

export namespace IAutoMovieMeshSkin {
  /** Material parameters for the posed surface's strain projection. */
  export interface IStrain {
    /**
     * Target upper bound on the principal stretch ratio, at least one.
     * Fixed anchors can prevent the surface from reaching the target.
     *
     * @minimum 1
     */
    maximum: number;

    /**
     * Screening lengths in metres, one per palette joint. The skin weights
     * blend squared lengths. Unblended vertices and vertices with a zero
     * blended length stay fixed. A decoded skin may carry a `Float64Array`
     * view instead.
     */
    radii: number[] | Float64Array;
  }
}
