/**
 * Completeness diagnostics for opt-in construction, core realization,
 * skin-rig/archive sub-stage, and CLI contact worker pool profiles captured
 * during profiled parity preparation runs (`parity-w0` and `parity-w1`;
 * #5146, #5148, #5150, #5151).
 *
 * Diagnostics report missing payloads, omitted stages, dropped counter keys,
 * archive-encode byte mismatches, or worker pool counter mismatches without
 * altering normal preparation behavior or cold-load acceptance gates.
 */
export interface IHumanPreparationProfileDiagnostics {
  /** Whether a non-null `construction.profile` object was captured. */
  readonly constructionPresent: boolean;

  /** Whether a non-null `realization.profile` object was captured. */
  readonly realizationPresent: boolean;

  /** Whether a non-null `skin.profile` object was captured. */
  readonly skinPresent: boolean;

  /** Whether a non-null `worker.profile` object was captured from `parity-w1`. */
  readonly workerPresent: boolean;

  /** True when all four profiles are present and every expected counter group propagated. */
  readonly complete: boolean;

  /** Ordered list of missing payloads, omitted stages, or malformed counter paths. */
  readonly missing: readonly string[];

  /** Compact scalar summary of the captured profile records for report readability. */
  readonly summary: {
    readonly constructionStages: number;
    readonly constructionPhases: number;
    readonly constructionFamilies: number;
    readonly constructionPieces: number;
    readonly realizationTotalMs: number | null;
    readonly realizationPhases: number;
    readonly realizationFamilies: number;
    readonly realizationFaces: number | null;
    readonly realizationVertices: number | null;
    readonly realizationTriangles: number | null;
    readonly skinSubStages: number;
    readonly skinStages: number;
    readonly skinEncodeSubStages: number;
    readonly skinEncodeHashedBytes: number | null;
    readonly workerCount: number | null;
    readonly workerFitItems: number | null;
    readonly workerSampleItems: number | null;
    readonly workerSampleWaves: number | null;
    readonly workerInitBakeCalls: number | null;
    readonly workerClearBakeCalls: number | null;
    readonly workerPerWorkerEntries: number;
    readonly workerTruncated: boolean | null;
  };
}
