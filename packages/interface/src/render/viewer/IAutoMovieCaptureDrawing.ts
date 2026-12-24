import type { IAutoMovieCaptureResolution } from "../capture/IAutoMovieCaptureResolution";
import type { IAutoMovieInspectionDiagnostics } from "../inspection/IAutoMovieInspectionDiagnostics";
import type { IAutoMovieInspectionDroppedLabel } from "../inspection/IAutoMovieInspectionDroppedLabel";
import type { IAutoMovieInspectionPick } from "../inspection/IAutoMovieInspectionPick";
import type { IAutoMovieInspectionTrail } from "../inspection/IAutoMovieInspectionTrail";
import type { IAutoMovieRasterImage } from "../scene/IAutoMovieRasterImage";
import type { IAutoMovieRasterLabel } from "../scene/IAutoMovieRasterLabel";

/**
 * What a host's draw function returns for one cell: the picture, the anchors of
 * the labels to stamp on it, and what drew it.
 *
 * The capture stamps each label on the still, records the backend and the
 * resolved camera beside the cell, and compares two rounds' stills pixel by
 * pixel only when both name the same backend. When supplied, findings and
 * coverage contribute to the capture's audit.
 */
export interface IAutoMovieCaptureDrawing {
  /** The drawn still, at the subject's raster. */
  picture: IAutoMovieRasterImage;

  /**
   * The PNG file `picture` was read from, when it holds more than the picture
   * can. Absent when the picture is all there is.
   */
  source?: IAutoMovieCaptureDrawing.ISource;

  /**
   * Labels to stamp, each with the pixel of the picture where its box's
   * top-left corner goes, such as the anchor of a mark.
   */
  labels: IAutoMovieRasterLabel[];

  /**
   * Requested labels left off the picture, each with its reason. Absent when
   * the request labels nothing or every label was painted.
   */
  readonly droppedLabels?: readonly IAutoMovieInspectionDroppedLabel[];

  /** Paths of the drawn bodies the pass has no picture of, when there are any. */
  readonly undrawn?: readonly string[];

  /**
   * Identity of the renderer that drew the still, such as `swiftshader` or a
   * GPU name; absent when the host does not state it.
   */
  backend?: string;

  /**
   * The resolved camera as text two rounds compare; a draw page writes the JSON
   * of its `IAutoMovieInspectionCamera`. The separate repeat text encodes the
   * supported fixed-view fields, including orthographic scale and up direction,
   * without promising arbitrary lens or clip settings. Absent when the host
   * does not state it.
   */
  camera?: string;

  /**
   * The view text that draws the resolved camera again, a fixed view as
   * `formatInspectionCameraView` writes it, which a later round copies as is;
   * absent when the host does not state it.
   */
  repeat?: string;

  /**
   * What each pattern of the cell's request and view resolved to, as
   * `resolveCapturePatterns` gives it on the draw page; absent when the host
   * does not state it.
   */
  resolved?: IAutoMovieCaptureResolution[];

  /**
   * Findings and coverage from this drawing's evaluated sample, when the host
   * supplies them.
   */
  diagnostics?: IAutoMovieInspectionDiagnostics;

  /**
   * Source-backed trail segments sampled for this drawing, when selected and
   * supplied. Capture retains their exact clocks and spatial units.
   */
  readonly motionTrails?: readonly IAutoMovieInspectionTrail[];

  /**
   * What lies under each point the cell's request picks, when the host supplies
   * it.
   */
  readonly picks?: readonly IAutoMovieInspectionPick[];
}

/** Named shapes of `IAutoMovieCaptureDrawing`. */
export namespace IAutoMovieCaptureDrawing {
  /** A deeper file of the drawn picture. */
  export interface ISource {
    /** The PNG file's bytes, as its writer made them. */
    bytes: Uint8Array;

    /**
     * Name of the curve that made `picture` from the file for a normal screen,
     * or null when `picture` holds the file's own values in 8 bits. With a
     * curve the still is the view and the file is kept beside it; without one,
     * and without a label to stamp, the still is the file itself.
     */
    curve: string | null;
  }
}
