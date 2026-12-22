/**
 * Five-array deformation rig specification for glTF/VRM skin export validation
 * and helper-joint weight collapse.
 */
export interface IGltfDeformationRig {
  /** Deformation joint names of length D = controlJointCount + helperCount. */
  readonly jointNames: readonly string[];
  /**
   * Control joint index followed by each deformation joint, length D.
   * Leading entries 0..J-1 must equal [0..J-1]; helper entries J..D-1 must
   * index a control joint in [0, J).
   */
  readonly controlJointIndices: readonly number[] | Int32Array;
  /**
   * Control joint index in [0, J) whose twist drives each deformation joint,
   * or -1 when the joint has no twist driver.
   */
  readonly twistDriverIndices: readonly number[] | Int32Array;
  /** Twist fraction for each deformation joint, length D. */
  readonly twistFractions: readonly number[] | Float32Array | Float64Array;
  /** Number of skinned vertices V. */
  readonly vertexCount: number;
  /** Influences per vertex in the source weight tables. */
  readonly stride: number;
  /** Flat joint indices of length vertexCount * stride. */
  readonly jointIndices: readonly number[] | Uint16Array | Int32Array;
  /** Flat skinning weights of length vertexCount * stride. */
  readonly jointWeights: readonly number[] | Float32Array | Float64Array;
}
