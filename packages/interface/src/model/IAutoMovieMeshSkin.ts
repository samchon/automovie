import type { AutoMovieSkinJoint } from "../skeleton/AutoMovieSkinJoint";
import type { IAutoMovieMeshSkinCorrectives } from "./IAutoMovieMeshSkinCorrectives";
import type { IAutoMovieSkinRollHelper } from "./IAutoMovieSkinRollHelper";

/**
 * Per-vertex skeletal binding: which bones influence each vertex and by how
 * much. Drives mesh deformation when the skeleton poses.
 *
 * Both arrays are grouped in `influences` slots per vertex (4 by default,
 * matching glTF 2.0's `JOINTS_0`/`WEIGHTS_0`; or 8, matching glTF 2.0's
 * `JOINTS_1`/`WEIGHTS_1` and Godot's `ARRAY_FLAG_USE_8_BONE_WEIGHTS`): vertex
 * `i` is influenced by `boneIndices[s*i .. s*i+s-1]` with normalized
 * `weights[s*i .. s*i+s-1]`, where `s = influences ?? 4`.
 *
 * Rig rest scale is ignored. A helper pose can stretch its own weighted
 * skin along its local axes about the helper origin. This stretch leaves
 * child joints in their rigid frames.
 *
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin, or a query its generator
 *   registers, replaces this type.
 */
export interface IAutoMovieMeshSkin {
  /**
   * Influences stored per vertex in `boneIndices` and `weights`; omission
   * means `4` (glTF 2.0 `JOINTS_0`/`WEIGHTS_0`), while `8` adds the second
   * vec4 pair (`JOINTS_1`/`WEIGHTS_1`).
   */
  influences?: 4 | 8;

  /**
   * The joint palette addressed by this mesh's bone indices. Entries can
   * name anatomical pivots, humanoid bones, skeleton helpers or roll
   * helpers declared in `rollHelpers`.
   */
  joints: AutoMovieSkinJoint[];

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
   * sums weighted unit dual quaternions aligned to the
   * hemisphere of the largest-weight joint, then normalizes one rigid transform
   * per vertex, which keeps volume but bulges slightly on a bent joint's
   * outside and flips once two influences differ by more than 180 degrees.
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
