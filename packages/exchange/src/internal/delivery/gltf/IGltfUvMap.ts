/** Affine map of one coordinate set: `u' = uu u + uv v + u0`, `v' = vu u + vv v + v0`. */
export interface IGltfUvMap {
  readonly uu: number;
  readonly uv: number;
  readonly vu: number;
  readonly vv: number;
  readonly u0: number;
  readonly v0: number;
}
