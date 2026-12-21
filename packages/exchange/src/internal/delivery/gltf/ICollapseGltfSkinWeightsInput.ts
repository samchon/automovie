/** Input for collapsing deformation-rig helper joints onto base control joints. */
export interface ICollapseGltfSkinWeightsInput {
  /** Number of leading control joints J (0 < J <= D). */
  readonly controlJointCount: number;
  /**
   * Length D: owning control joint index in [0, J - 1] for each deformation joint.
   * Leading control entries satisfy `controlJointIndices[j] === j` for `0 <= j < J`.
   */
  readonly controlJointIndices: Int32Array;
  /** Number of vertices V in the skinned mesh. */
  readonly vertexCount: number;
  /** Sparse per-vertex deformation joint indices, length `vertexCount * stride`. */
  readonly jointIndices: Uint16Array | Int32Array;
  /** Sparse per-vertex skinning weights, length `vertexCount * stride`. */
  readonly jointWeights: Float32Array | Float64Array;
  /** Input influence slots per vertex (e.g. 4 or 8). */
  readonly stride: number;
  /** Target maximum influences per vertex after helper collapse (default: `stride`). */
  readonly maxInfluences?: number;
}
