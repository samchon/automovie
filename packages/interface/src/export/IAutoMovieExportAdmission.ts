import type { IAutoMovieExportError } from "../errors/IAutoMovieExportError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieExportPrepared } from "./IAutoMovieExportPrepared";
import type { IAutoMovieExportReport } from "./IAutoMovieExportReport";
import type { IAutoMovieExportResource } from "./IAutoMovieExportResource";
import type { IAutoMovieExportSignal } from "./IAutoMovieExportSignal";

/** A successful synchronous capture. No output bytes have been produced. */
export interface IAutoMovieExportAdmission {
  /** Independently owned findings and capture metadata. */
  readonly report: IAutoMovieExportReport;

  /**
   * Consume this admission to plan a complete delivery.
   *
   * Resolve external identities from immutable bytes. Return null for an
   * unavailable resource. The prepared writer takes ownership on success.
   *
   * Cancellation stops new resource reads and releases the capture. Pass
   * the same signal into storage operations so a pending read can settle.
   * Findings already observed precede the cancellation in the error list.
   */
  prepare(
    resolve?: (resource: IAutoMovieExportResource) => Promise<Uint8Array | null>,
    signal?: IAutoMovieExportSignal,
  ): Promise<IAutoMovieResult<IAutoMovieExportPrepared, IAutoMovieExportError, IAutoMovieExportReport>>;

  /** Release an unused capture. Repeated calls have no effect. */
  dispose(): void;
}
