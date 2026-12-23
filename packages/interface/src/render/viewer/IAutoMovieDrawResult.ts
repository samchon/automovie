import type { IAutoMovieInspectionCamera } from "../camera/IAutoMovieInspectionCamera";
import type { IAutoMovieCaptureResolution } from "../capture/IAutoMovieCaptureResolution";
import type { IAutoMovieInspectionDiagnostics } from "../inspection/IAutoMovieInspectionDiagnostics";
import type { IAutoMovieInspectionDroppedLabel } from "../inspection/IAutoMovieInspectionDroppedLabel";
import type { IAutoMovieInspectionLegendEntry } from "../inspection/IAutoMovieInspectionLegendEntry";
import type { IAutoMovieInspectionPick } from "../inspection/IAutoMovieInspectionPick";
import type { IAutoMovieInspectionTrail } from "../inspection/IAutoMovieInspectionTrail";
import type { IAutoMovieLandmarkSet } from "../inspection/IAutoMovieLandmarkSet";
import type { IAutoMovieTrackedPoint } from "../inspection/IAutoMovieTrackedPoint";
import type { IAutoMovieWholeBodyLandmarkState } from "../inspection/IAutoMovieWholeBodyLandmarkState";
import type { IAutoMovieRasterLabel } from "../scene/IAutoMovieRasterLabel";
import type { IAutoMovieSemanticMask } from "../scene/IAutoMovieSemanticMask";
import type { IAutoMovieDrawnFilmCameras } from "./IAutoMovieDrawnFilmCameras";
import type { IAutoMovieDrawnMouth } from "./IAutoMovieDrawnMouth";

/**
 * What a draw page returns for one `IAutoMovieDrawCall`: the picture as base64
 * RGBA rows from the top, the labels to stamp, the legend of the marks drawn,
 * the camera the view resolved to, and the paths each pattern resolved to.
 *
 * It crosses out of the page as JSON, so the picture is text;
 * `decodeDrawPixels` turns it back into a raster on the host. A production
 * scene can attach its findings and coverage from the same evaluated sample.
 *
 * @todo Waits for the engine to tie any declared channel to a sound. Then that
 *   channel replaces the mouth here.
 */
export interface IAutoMovieDrawResult {
  /** Base64 of `width * height * 4` RGBA bytes, rows from the top. */
  pixels: string;

  /** Picture width in pixels. */
  width: number;

  /** Picture height in pixels. */
  height: number;

  /**
   * Labels the inspection placed, each with the pixel of its box's top-left
   * corner.
   */
  labels: IAutoMovieRasterLabel[];

  /**
   * Requested labels left off the picture, each with its reason. Absent when
   * the request labels nothing or every label was painted.
   */
  readonly droppedLabels?: readonly IAutoMovieInspectionDroppedLabel[];
  /**
   * One entry per colour of the marks in the picture with its count, then the
   * surface colours of the faces shade, as the applied inspection lists them.
   */
  legend: IAutoMovieInspectionLegendEntry[];

  /** The camera the view resolved to. */
  camera: IAutoMovieInspectionCamera;

  /**
   * The cameras of a delivered beauty picture, one per composited layer;
   * absent from every other picture.
   */
  filmCameras?: IAutoMovieDrawnFilmCameras;

  /**
   * What each pattern of the call's request and view resolved to among the
   * scene's object paths and the paths of the marks it drew: topmost paths and
   * counts, never geometry.
   */
  resolved: IAutoMovieCaptureResolution[];

  /**
   * Findings and coverage from the evaluated sample, when supplied by the
   * subject.
   */
  diagnostics?: IAutoMovieInspectionDiagnostics;

  /**
   * What lies under each point the request picks, in the request's order, on
   * the delivered scene at the call's second through the resolved camera.
   * Absent when the request picks none.
   */
  readonly picks?: readonly IAutoMovieInspectionPick[];

  /**
   * Where each of the call's `track` points is in this picture, in its order.
   * Absent when the call tracks none.
   */
  readonly tracked?: readonly IAutoMovieTrackedPoint[];

  /**
   * What the `coco-wholebody` pose pass did with each of the call's
   * `landmarks`, in their order. Absent when the pass drew none.
   */
  readonly landmarks?: readonly IAutoMovieWholeBodyLandmarkState[];

  /**
   * Bounded segments sampled for the drawn trail selection, with source-backed
   * motion evidence and the exact played clock. Absent without such evidence.
   */
  readonly motionTrails?: readonly IAutoMovieInspectionTrail[];

  /**
   * For the `mask` shade only: the semantic palette attached to the scene,
   * which `applyRenderMode` painted the mask with, or null when the scene
   * carries none and the mask colours each object by its name. Absent for every other
   * shade. The choice is made in the page, so the page reports it for a host
   * that records the mask's convention.
   */
  semanticMask?: IAutoMovieSemanticMask | null;

  /** The subject's landmark set that a pose picture shows; absent without one. */
  landmarkSet?: IAutoMovieLandmarkSet;

  /**
   * Paths of the drawn bodies that the pass has no picture of. Absent when it
   * shows them all, or does not tell.
   */
  undrawn?: readonly string[];

  /**
   * The dialogue mouths the subject read while it was placed at the call's
   * second, one per actor in the order first read; absent when the subject took
   * no dialogue mouths.
   */
  mouths?: IAutoMovieDrawnMouth[];
}
