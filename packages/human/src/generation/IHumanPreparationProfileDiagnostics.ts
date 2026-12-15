/**
 * Completeness diagnostics for opt-in construction and core realization
 * profiles captured during a profiled `parity-w0` preparation run (#5146).
 *
 * Diagnostics report missing payloads, omitted stages, or dropped counter keys
 * without altering normal preparation behavior or cold-load acceptance gates.
 */
export interface IHumanPreparationProfileDiagnostics {
  /** Whether a non-null `construction.profile` object was captured. */
  readonly constructionPresent: boolean;

  /** Whether a non-null `realization.profile` object was captured. */
  readonly realizationPresent: boolean;

  /** True when both profiles are present and every expected counter group propagated. */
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
  };
}
