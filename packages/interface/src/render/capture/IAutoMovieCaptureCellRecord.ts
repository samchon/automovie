import type { IAutoMovieInspectionDiagnostics } from "../inspection/IAutoMovieInspectionDiagnostics";
import type { IAutoMovieInspectionDroppedLabel } from "../inspection/IAutoMovieInspectionDroppedLabel";
import type { IAutoMovieInspectionPick } from "../inspection/IAutoMovieInspectionPick";
import type { IAutoMovieInspectionTrail } from "../inspection/IAutoMovieInspectionTrail";
import type { IAutoMovieCaptureResolution } from "./IAutoMovieCaptureResolution";
import type { IAutoMovieCaptureSelection } from "./IAutoMovieCaptureSelection";
import type { IAutoMovieCaptureTime } from "./IAutoMovieCaptureTime";

/**
 * Records what a planned capture cell draws, its sheet position and its
 * outcome.
 *
 * The capture run creates one record per planned cell. Consumers borrow its
 * nested selection, time and resolution data, which may remain mutable. Subject
 * time, sheet position and pixel hash identify different aspects of the cell.
 */
export type IAutoMovieCaptureCellRecord =
  IAutoMovieCaptureCellRecord.ICellMetadata &
    (IAutoMovieCaptureCellRecord.IDrawn | IAutoMovieCaptureCellRecord.IFailed);

/** Metadata and outcomes of a recorded capture cell. */
export namespace IAutoMovieCaptureCellRecord {
  /** What a planned cell draws and where it sits, whatever its outcome. */
  export interface ICellMetadata {
    /** Position in the plan, from zero. */
    index: number;

    /** The cell's name, its still's file stem. */
    name: string;

    /** Which objects the cell draws. */
    selection: IAutoMovieCaptureSelection;

    /** The instant drawn. */
    time: IAutoMovieCaptureTime;

    /** The view text drawn through. */
    view: string;

    /** The shade drawn in. */
    pass: string;

    /**
     * Label of the subject's named instant at the cell's second, or null when
     * the second is not one.
     */
    label: string | null;

    /**
     * Id of the build-up stage whose completed state the cell draws, present
     * only when the plan draws stages. An audit reads the stage here without
     * parsing the cell name.
     */
    stage?: string;

    /** File name of the sheet the cell is on. */
    sheet: string;

    /** Row of the cell on its sheet, from zero at the top. */
    row: number;

    /** Column of the cell on its sheet, from zero at the left. */
    column: number;
  }

  /** A cell whose draw failed, with the failure's message. */
  export interface IFailed {
    /** The draw function failed; the sheet shows a marked cell in its place. */
    success: false;

    /** The failure's message. */
    cause: string;
  }

  /** Per-view address for the source evidence retained by this record. */
  export interface IInspection {
    /** Scope owning this cell's findings and coverage. */
    readonly scope: string;

    /** Source evidence supplied by the producer at this exact placement. */
    readonly model?: IAutoMovieInspectionDiagnostics.IModel;
  }

  /** The file a still for a normal screen was made from. */
  export interface ISource {
    /** File name of the PNG with the values as they are. */
    readonly file: string;

    /**
     * Lowercase hexadecimal SHA-256 of that file's bytes.
     *
     * @pattern ^[0-9a-f]{64}$
     */
    readonly fileSha256: string;

    /** Name of the curve that made the still from it. */
    readonly curve: string;
  }

  /** A still written to the capture folder, with the evidence it drew. */
  export interface IDrawn {
    /** Inspection scope and inputs when the placed source supplied them. */
    readonly inspection?: IInspection;

    /** The still was drawn and written. */
    success: true;

    /** File name of the still. */
    file: string;

    /**
     * Content hash of the still's pixels, from
     * `AutoMovieRenderPicture.hashRasterImage`.
     */
    hash: string;

    /**
     * Lowercase hexadecimal SHA-256 of the stored still's encoded file bytes.
     *
     * @pattern ^[0-9a-f]{64}$
     */
    fileSha256: string;

    /**
     * The picture's own values, kept beside a still that shows them for a
     * normal screen. Absent when the still holds the values themselves.
     */
    readonly source?: ISource;

    /**
     * Identity of the renderer that drew it, or null when the host did not
     * state it.
     */
    backend: string | null;

    /**
     * Resolved camera as written by the host, or null if omitted. A draw page
     * writes its `IAutoMovieInspectionCamera` as JSON.
     */
    camera: string | null;

    /**
     * A fixed view with its scale and up direction when needed. A later round
     * copies the text to draw the same camera. Null if the host omitted it.
     */
    repeat: string | null;

    /**
     * Topmost resolved paths and counts for each request and view pattern, or
     * null if omitted.
     */
    resolved: IAutoMovieCaptureResolution[] | null;

    /**
     * Selected source-backed motion trail segments written with this still,
     * including their bounded samples. Absent when that evidence was not read.
     */
    readonly motionTrails?: readonly IAutoMovieInspectionTrail[];

    /**
     * Requested labels the still omits, each with its reason. Absent when every
     * requested label was stamped or none was requested.
     */
    readonly droppedLabels?: readonly IAutoMovieInspectionDroppedLabel[];

    /**
     * Paths of the drawn bodies that the still's pass has no picture of, such as
     * a horse among the keypoints of people. Absent when there are none.
     */
    readonly undrawn?: readonly string[];

    /**
     * What lies under each point the cell's request picks, in the request's
     * order. Absent when the request picks none or the host did not state it.
     */
    readonly picks?: readonly IAutoMovieInspectionPick[];
  }
}
