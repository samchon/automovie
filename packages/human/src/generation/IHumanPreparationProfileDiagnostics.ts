/**
 * Completeness diagnostics for opt-in construction, core realization, and
 * skin-rig/archive sub-stage profiles captured during a profiled `parity-w0`
 * preparation run (#5146, #5148, #5151).
 *
 * Diagnostics report missing payloads, omitted stages, dropped counter keys,
 * or archive-encode byte mismatches without altering normal preparation
 * behavior or cold-load acceptance gates.
 */
export interface IHumanPreparationProfileDiagnostics {
  /** Whether a non-null `construction.profile` object was captured. */
  readonly constructionPresent: boolean;

  /** Whether a non-null `realization.profile` object was captured. */
  readonly realizationPresent: boolean;

  /** Whether a non-null `skin.profile` object was captured. */
  readonly skinPresent: boolean;

  /** True when all three profiles are present and every expected counter group propagated. */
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
  };
}
