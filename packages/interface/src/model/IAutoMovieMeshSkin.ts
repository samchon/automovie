import type { AutoMovieSkinJoint } from "../skeleton/AutoMovieSkinJoint";
import type { IAutoMovieSkinRollHelper } from "./IAutoMovieSkinRollHelper";

/**
 * Per-vertex skeletal binding: which bones influence each vertex and by how
 * much. Drives mesh deformation when the skeleton poses.
 *
 * Both arrays are grouped in fours per vertex (glTF's four-influences
 * convention): vertex `i` is influenced by `boneIndices[4i .. 4i+3]` with
 * normalized `weights[4i .. 4i+3]`.
 *
 * Every bone transform is rigid, because rig rest scale is ignored by
 * convention, so both blend methods receive rotations and translations only.
 */
export interface IAutoMovieMeshSkin {
  /**
   * The joints any vertex may be bound to: humanoid bones from the model's
   * skeleton plus any roll helpers declared in `rollHelpers`.
   */
  joints: AutoMovieSkinJoint[];

  /**
   * Optional VRM 1.0 roll-constrained helper joints derived from humanoid bones
   * (such as upper-arm, forearm and thigh twist helpers).
   */
  rollHelpers?: IAutoMovieSkinRollHelper[];

  /** Per-vertex bone indices into `joints`, grouped in fours. */
  boneIndices: number[];

  /**
   * Finite per-vertex weights in `[0,1]`, grouped in fours. Admission accepts
   * an absolute sum error of at most `1e-6` from one; viewer construction then
   * normalizes its skin buffer.
   */
  weights: number[];

  /**
   * How a vertex blends its joints' transforms; omission means `"linear"`.
   *
   * `"linear"` sums the weighted joint matrices; the sum is not rigid, so a
   * strongly bent joint collapses and a twisted one pinches.
   * `"dual-quaternion"` sums weighted unit dual quaternions aligned to the
   * hemisphere of the largest-weight joint, then normalizes one rigid transform
   * per vertex, which keeps volume but bulges slightly on a bent joint's
   * outside and flips once two influences differ by more than 180 degrees.
   *
   * `AutoMovieEngineSkinning.prepareSkinMesh` in `@automovie/engine` evaluates
   * the same formula the viewer's shader draws. A dual-quaternion skin needs a
   * uniform part scale; admission refuses a non-uniform one.
   */
  method?: "linear" | "dual-quaternion";
}
