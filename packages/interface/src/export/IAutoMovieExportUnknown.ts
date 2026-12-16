import type { AutoMovieExportMetric } from "./AutoMovieExportMetric";

/** No reliable residual is available. This cannot satisfy a numeric budget. */
export interface IAutoMovieExportUnknown {
  /** Evidence kind. */
  readonly type: "unknown";

  /** Missing quantity, or null for an unquantifiable semantic change. */
  readonly metric: AutoMovieExportMetric | null;

  /** Why the conversion could not be measured. */
  readonly reason: string;
}
