import type { IAutoMovieCaptureCellRecord } from "./IAutoMovieCaptureCellRecord";
import type { IAutoMovieCaptureCompleteRecord } from "./IAutoMovieCaptureCompleteRecord";
import type { IAutoMovieCaptureRecordDrawnCell } from "./IAutoMovieCaptureRecordDrawnCell";
import type { IAutoMovieCaptureRecordFailedCell } from "./IAutoMovieCaptureRecordFailedCell";
import type { IAutoMovieCaptureRecordObserved } from "./IAutoMovieCaptureRecordObserved";
import type { IAutoMovieCaptureRecordRunning } from "./IAutoMovieCaptureRecordRunning";
import type { IAutoMovieCaptureRecordUnobserved } from "./IAutoMovieCaptureRecordUnobserved";
import type { IAutoMovieCaptureTime } from "./IAutoMovieCaptureTime";
import type { IAutoMovieInspectionDiagnostics } from "./IAutoMovieInspectionDiagnostics";

/**
 * The `record.json` a capture writes in its folder: enough to repeat every cell
 * and to know which were not drawn, any diagnostics from the drawn samples, and
 * the list of every file the capture owns.
 *
 * A capture writes a `running` record listing the files it is about to write
 * before it writes any, and the `complete` record last, so a folder interrupted
 * at any step still says which of its files the capture owns and the next run
 * replaces them. `.agents/skills/visual-debugging/capture.md` asks a record to
 * keep the source revision, the input, the time, the resolved camera, the pass,
 * the raster and the renderer, and to keep a cell that could not be drawn with
 * its cause.
 */
export type IAutoMovieCaptureRecord =
  | IAutoMovieCaptureRecordRunning
  | IAutoMovieCaptureCompleteRecord;

/** Comparison evidence and observations of a capture record. */
export namespace IAutoMovieCaptureRecord {
  /** The evidence of an earlier round needed for a new round's comparison. */
  export interface IComparison {
    /**
     * Earlier cells in capture order, with their comparison identity and
     * output.
     */
    readonly rows: readonly IAutoMovieCaptureCellRecord[];

    /** Earlier audit when the round recorded its inspection diagnostics. */
    readonly diagnostics?: IAutoMovieInspectionDiagnostics.IAudit;
  }

  /** A usable diagnostic record, or why the stored value supplies none. */
  export type IObservation =
    | IAutoMovieCaptureRecordObserved
    | IAutoMovieCaptureRecordUnobserved;

  /** One recorded cell and its draw outcome. */
  export type IObservationCell =
    | IAutoMovieCaptureRecordDrawnCell
    | IAutoMovieCaptureRecordFailedCell;

  /** A compared error for which an audit lacks coverage. */
  export interface IUnmatchedError {
    /** The source-owned continuity occurrence. */
    readonly scope: string;
    /** Name of its diagnostic check. */
    readonly check: string;
    /** The check's evidence identity. */
    readonly key: string;
    /** Uncovered intervals in seconds, absent when their extent is unknown. */
    readonly uncovered?: readonly IAutoMovieInspectionDiagnostics.IInterval[];
  }

  /** Address of one sample in a capture's view, render pass and clock. */
  export interface IObservedCellAddress {
    /** Recorded view text. */
    readonly view: string;
    /** Recorded render pass. */
    readonly pass: string;
    /** Recorded subject clock and any corresponding frame. */
    readonly time: IAutoMovieCaptureTime;
  }
}
