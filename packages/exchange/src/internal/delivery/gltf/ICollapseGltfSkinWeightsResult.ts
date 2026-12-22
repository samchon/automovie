/** Result of collapsing deformation-rig helper joints onto base control joints. */
export interface ICollapseGltfSkinWeightsResult {
  /** Output per-vertex control joint indices (zero-copy original when uncollapsed). */
  readonly jointIndices: Uint16Array | Int32Array;
  /** Output per-vertex control weights (zero-copy original when uncollapsed). */
  readonly jointWeights: Float32Array | Float64Array;
  /** Output influence slots per vertex. */
  readonly stride: number;
  /** True when helper joints were folded or influence count was reduced. */
  readonly collapsed: boolean;
  /** Maximum per-vertex discarded weight mass across the mesh after top-k selection. */
  readonly maxDiscardedWeight: number;
}
