import type { IAutoMovieExportError } from "../errors/IAutoMovieExportError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieExportDelivery } from "./IAutoMovieExportDelivery";
import type { IAutoMovieExportReport } from "./IAutoMovieExportReport";

/** Single-use writer bound to the approved layout and captured generation. */
export interface IAutoMovieExportPrepared {
  /** Detached preview of the final decisions. */
  readonly report: IAutoMovieExportReport;

  /**
   * Exact size of the entire file set, including all padding.
   *
   * @exclusiveMinimum 0
   */
  readonly bytes: number;

  /** Consume the plan, release all pinned inputs and return the complete set. */
  write(): IAutoMovieResult<IAutoMovieExportDelivery, IAutoMovieExportError, IAutoMovieExportReport>;

  /** Release an unused preview. Repeated calls have no effect. */
  dispose(): void;
}
