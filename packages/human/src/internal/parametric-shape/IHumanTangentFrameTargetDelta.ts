/**
 * One morph target's transported rest-space position and optional normal deltas
 * for a reshaped master mesh (#5154).
 *
 * Structurally compatible with `@automovie/render`'s
 * `IAutoMovieRenderShapeMorphDelta` so live parametric frames pass directly
 * into `instance.applyShape`.
 */
export interface IHumanTangentFrameTargetDelta {
  /** Morph target name matching the master mesh's target list. */
  readonly name: string;

  /**
   * Ascending source vertex indices moved by this target, or null when dense.
   */
  readonly indices: Uint32Array | null;

  /** Transported position deltas `[dx, dy, dz, ...]` in metres. */
  readonly positions: Float32Array;

  /** Transported normal deltas `[dnx, dny, dnz, ...]`, or null when absent. */
  readonly normals: Float32Array | null;
}
