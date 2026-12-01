import type { IAutoMovieCaptureRecord } from "./IAutoMovieCaptureRecord";
import type { IAutoMovieInspectionDiagnostics } from "./IAutoMovieInspectionDiagnostics";

/** The already recorded facts used to verify one diagnostic selection. */
export interface IAutoMovieCaptureRecordObserved
  extends IAutoMovieInspectionDiagnostics.IObservations {
  /** The record has the required observation fields. */
  readonly success: true;
  /** Name of the captured subject. */
  readonly subject: string;
  /** Cell identity, clock and still information in capture order. */
  readonly rows: readonly IAutoMovieCaptureRecord.IObservationCell[];
  /** Compared errors with incomplete coverage, in record order. */
  readonly unmatched: readonly IAutoMovieCaptureRecord.IUnmatchedError[];
}
