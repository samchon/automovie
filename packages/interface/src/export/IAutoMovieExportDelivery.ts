import type { IAutoMovieExportError } from "../errors/IAutoMovieExportError";
import type { IAutoMovieExportFile } from "./IAutoMovieExportFile";
import type { IAutoMovieExportReport } from "./IAutoMovieExportReport";

/** A complete, independently owned set of files and its private audit record. */
export interface IAutoMovieExportDelivery {
  /**
   * Main glTF or GLB file first, then relative resources in deterministic order.
   *
   * @minItems 1
   */
  readonly files: readonly IAutoMovieExportFile[];

  /** Transfer decisions and evidence for this exact set. */
  readonly report: IAutoMovieExportReport;

  /** A failure to release source resources after the files became independent. */
  readonly cleanupError?: IAutoMovieExportError;
}
