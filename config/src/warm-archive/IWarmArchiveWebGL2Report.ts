import type { IWarmArchiveParametricMetrics } from "#config/warm-archive/IWarmArchiveParametricMetrics";

/**
 * Specimen-agnostic WebGL2 verification report returned by
 * `checkWarmArchiveWebGL2` for any pre-prepared warm human skin archive
 * (#5149, #5152, #5154).
 *
 * Separates CPU staging, WebGL2 GPU submission (`renderer.render` consuming
 * every edited step), and float32 readback boundaries, and reports both mean
 * and worst-step (`Max`) timings.
 */
export interface IWarmArchiveWebGL2Report {
  /** Encoded `.skin` archive size in bytes read from disk. */
  readonly archiveBytes: number;

  /** Wall-clock milliseconds spent decoding the verified skin archive. */
  readonly decodeMs: number;

  /** Wall-clock milliseconds spent in `AutoMovieRenderPreparedModel.prepare`. */
  readonly prepareMs: number;

  /** Wall-clock milliseconds spent in `prepared.instantiate`. */
  readonly instantiateMs: number;

  /** Number of split skinned pieces visited by `AutoMovieRenderSkinReadback`. */
  readonly pieceCount: number;

  /** Source body mesh vertex count read from unboxed typed buffers. */
  readonly bodyVertices: number;

  /** Number of morph targets declared on the decoded body mesh. */
  readonly morphTargetCount: number;

  /** `prepared.morphBytes` reported on the prepared render model. */
  readonly preparedMorphBytes: number;

  /** `group.userData.automovieMorphBytes` reported on the live render instance. */
  readonly groupMorphBytes: number;

  /** `measureAutoMovieRenderInventory` sparse morph `textureBytes` on the decoded model. */
  readonly inventoryMorphBytes: number;

  /** Total accumulated WebGL2 error codes across all passes. */
  readonly glErrorCount: number;

  /** Count of lit non-black RGBA pixels drawn on the beauty pass. */
  readonly litNonEmptyPixels: number;

  /**
   * Count of split `PosedSkinnedMesh` pieces whose culling sphere fell back
   * from conservative `O(J + T_active)` bounds to exact CPU vertex skinning.
   */
  readonly cullingExactFallbacks: number;

  /** Wall-clock milliseconds spent in initial float32 GPU readback (`AutoMovieRenderSkinReadback`). */
  readonly initialReadbackMs: number;

  /** Maximum GPU-vs-CPU vertex error in metres across all pieces in initial posed + expressed state. */
  readonly maxInitialGpuError: number;

  /** Average wall-clock milliseconds per warm `applyExpression + applyPose` frame (10 frames). */
  readonly applyPoseAvgMs: number;

  /** Worst single-frame milliseconds per warm `applyExpression + applyPose` frame (10 frames). */
  readonly applyPoseMaxMs: number;

  /** Average CPU milliseconds (`applyShape + applyPose`) across steady-state standalone drag steps (`step >= 1`). */
  readonly applyShapeCpuAvgMs: number;

  /** Worst single-step CPU milliseconds (`applyShape + applyPose`) across steady-state standalone drag steps (`step >= 1`). */
  readonly applyShapeCpuMaxMs: number;

  /** Average WebGL2 GPU submission milliseconds (`renderer.render` consuming edited buffers) across steady-state standalone drag steps (`step >= 1`). */
  readonly applyShapeGpuSubmitAvgMs: number;

  /** Worst single-step WebGL2 GPU submission milliseconds across steady-state standalone drag steps (`step >= 1`). */
  readonly applyShapeGpuSubmitMaxMs: number;

  /** First-step total milliseconds (`applyShape + applyPose + renderer.render`) including initial detach. */
  readonly applyShapeFirstStepMs: number;

  /** Average total frame milliseconds (`applyShape + applyPose + renderer.render`) across steady-state standalone drag steps (`step >= 1`), excluding readback. */
  readonly applyShapeFrameAvgMs: number;

  /** Worst single-step total frame milliseconds across steady-state standalone drag steps (`step >= 1`), excluding readback. */
  readonly applyShapeFrameMaxMs: number;

  /** Worst single-step total frame milliseconds across ALL standalone drag steps (`0..N-1`), including first-step detach. */
  readonly applyShapeAllStepsMaxMs: number;

  /** Wall-clock milliseconds spent in out-of-loop float32 readback after standalone `applyShape`. */
  readonly applyShapeReadbackMs: number;

  /** Maximum GPU-vs-CPU vertex error in metres across all pieces after standalone `applyShape` and `applyPose`. */
  readonly maxPostApplyShapeGpuError: number;

  /** Resident WebGL2 geometry count at step 0 of the standalone `applyShape` drag loop. */
  readonly memoryGeometriesStep0: number;

  /** Resident WebGL2 geometry count at the final step of the standalone `applyShape` drag loop. */
  readonly memoryGeometriesStepLast: number;

  /** Resident WebGL2 texture count at step 0 of the standalone `applyShape` drag loop. */
  readonly memoryTexturesStep0: number;

  /** Resident WebGL2 texture count at the final step of the standalone `applyShape` drag loop. */
  readonly memoryTexturesStepLast: number;

  /**
   * Whether `prepared.bodyMesh` kept its lazy `positions`, `normals` and
   * `indices` getters unmaterialized throughout prepare, playback, readback,
   * standalone `applyShape`, and optional `#5154` parametric evaluation.
   */
  readonly lazyGettersPreserved: boolean;

  /**
   * End-to-end `#5154` `AutoMovieHumanParametricShape.evaluate + applyShape`
   * verification metrics when a parametric driver was provided, else `null`.
   */
  readonly parametric: IWarmArchiveParametricMetrics | null;
}
