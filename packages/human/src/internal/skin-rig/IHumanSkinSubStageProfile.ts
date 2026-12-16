/**
 * One bounded opt-in diagnostic sub-stage emitted during cold skin preparation
 * or archive encoding (`#5148`, `#5151`).
 *
 * Emitted only when the caller supplies an `onSubStage` callback. Each record
 * aggregates one bounded sub-stage with elapsed wall-clock milliseconds and
 * optional repeated-work counters; per-vertex or per-iteration events are never
 * emitted. Kept function-valued on option objects so content hashing omits it.
 */
export interface IHumanSkinSubStageProfile {
  /** Parent stage (`"weights"`, `"weld"`, `"bodyTransfer"`, `"bodyWeights"`, `"faceBinding"`, `"lining"`, `"physical"`, `"faceUnits"`, `"model"`, `"encode"`). */
  readonly stage: string;

  /** Bounded sub-stage identifier within the parent stage. */
  readonly subStage: string;

  /** Elapsed wall-clock milliseconds for this sub-stage. */
  readonly milliseconds: number;

  /** Optional aggregated counts of repeated work observed in this sub-stage. */
  readonly counts?: Readonly<Record<string, number>>;
}
