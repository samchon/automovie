/**
 * End-to-end `#5154` `AutoMovieHumanParametricShape.evaluate + applyShape`
 * WebGL2 verification metrics measured on a clean sibling instance from a
 * decoded warm skin archive.
 *
 * Separates one-time calibration/preparation from per-step CPU evaluation,
 * `applyShape` buffer staging, `applyPose` consumption, WebGL2 GPU submission
 * (`renderer.render`), and out-of-loop float32 readback, and reports both mean
 * and worst-step (`Max`) timings so first-step detach or tail spikes are never
 * masked by averaging.
 */
export interface IWarmArchiveParametricMetrics {
  /** Wall-clock milliseconds spent preparing specimen calibration inputs before `AutoMovieHumanParametricShape.prepare`. */
  readonly calibrationMs: number;

  /** Wall-clock milliseconds spent inside `AutoMovieHumanParametricShape.prepare`. */
  readonly prepareMs: number;

  /** Whether evaluating neutral parameters returned `identity: true` and `Object.is` bit-exact rest positions. */
  readonly neutralIdentityExact: boolean;

  /** Average milliseconds spent in `evaluate` across all drag steps. */
  readonly evaluateAvgMs: number;

  /** Worst single-step milliseconds spent in `evaluate` across all drag steps. */
  readonly evaluateMaxMs: number;

  /** Average milliseconds spent in `applyShape` across steady-state drag steps (`step >= 2`). */
  readonly applyShapeAvgMs: number;

  /** Worst single-step milliseconds spent in `applyShape` across steady-state drag steps (`step >= 2`). */
  readonly applyShapeMaxMs: number;

  /** Worst single-step milliseconds spent in `applyShape` across ALL drag steps (`1..N`, including first-step detach). */
  readonly applyShapeAllStepsMaxMs: number;

  /** Average milliseconds spent in CPU `evaluate + applyShape + applyPose` across steady-state steps (`step >= 2`). */
  readonly cpuTotalAvgMs: number;

  /** Worst single-step milliseconds spent in CPU `evaluate + applyShape + applyPose` across steady-state steps (`step >= 2`). */
  readonly cpuTotalMaxMs: number;

  /** Worst single-step milliseconds spent in CPU `evaluate + applyShape + applyPose` across ALL drag steps (`1..N`). */
  readonly cpuAllStepsMaxMs: number;

  /** Average milliseconds spent in WebGL2 GPU submission (`renderer.render` consuming the edited frame) across steady-state steps (`step >= 2`). */
  readonly gpuSubmitAvgMs: number;

  /** Worst single-step milliseconds spent in WebGL2 GPU submission (`renderer.render`) across steady-state steps (`step >= 2`). */
  readonly gpuSubmitMaxMs: number;

  /** End-to-end milliseconds (`evaluate + applyShape + applyPose + renderer.render`) of step 1 (includes first-time buffer/layout detachment). */
  readonly firstStepEndToEndMs: number;

  /** Average end-to-end milliseconds (`evaluate + applyShape + applyPose + renderer.render`) across steady-state steps (`step >= 2`), excluding float32 readback. */
  readonly steadyEndToEndAvgMs: number;

  /** Worst single-step end-to-end milliseconds across steady-state steps (`step >= 2`), excluding float32 readback. */
  readonly steadyEndToEndMaxMs: number;

  /** Worst single-step end-to-end milliseconds across ALL drag steps (`1..N`, including first-step detach). */
  readonly allStepsEndToEndMaxMs: number;

  /** Wall-clock milliseconds spent in out-of-loop float32 GPU readback (`AutoMovieRenderSkinReadback`) after the drag. */
  readonly readbackMs: number;

  /** Maximum Euclidean rest-vertex displacement in metres produced by the supported slider edit. */
  readonly maxDisplacementM: number;

  /** Maximum GPU-vs-CPU readback error in metres after real `evaluate + applyShape + applyPose`. */
  readonly postEditGpuError: number;

  /** Whether restoring neutral parameters returned `identity: true`. */
  readonly restoreIdentityExact: boolean;

  /** Maximum CPU rest-vertex error in metres after restoring neutral parameters. */
  readonly restoreCpuMaxErrorM: number;

  /** Maximum GPU-vs-CPU error in metres on the restored frame after `applyShape + applyPose`. */
  readonly restoreGpuVsCpuErrorM: number;

  /** Maximum posed GPU vertex discrepancy in metres between the restored frame and the initial pre-edit posed GPU frame. */
  readonly restoreVsInitialGpuErrorM: number;

  /** Resident WebGL2 geometry count at step 1 of the parametric drag loop. */
  readonly memoryGeometriesStep1: number;

  /** Resident WebGL2 geometry count at the final step of the parametric drag loop. */
  readonly memoryGeometriesStepLast: number;

  /** Resident WebGL2 texture count at step 1 of the parametric drag loop. */
  readonly memoryTexturesStep1: number;

  /** Resident WebGL2 texture count at the final step of the parametric drag loop. */
  readonly memoryTexturesStepLast: number;
}
