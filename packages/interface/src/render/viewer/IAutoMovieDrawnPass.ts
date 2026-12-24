import type { IAutoMovieInspectionDiagnostics } from "../inspection/IAutoMovieInspectionDiagnostics";
import type { IAutoMovieInspectionPick } from "../inspection/IAutoMovieInspectionPick";
import type { IAutoMovieLandmarkSet } from "../inspection/IAutoMovieLandmarkSet";
import type { IAutoMovieTrackedPoint } from "../inspection/IAutoMovieTrackedPoint";
import type { IAutoMovieWholeBodyLandmarkState } from "../inspection/IAutoMovieWholeBodyLandmarkState";
import type { IAutoMovieRasterImage } from "../scene/IAutoMovieRasterImage";
import type { IAutoMovieSemanticMask } from "../scene/IAutoMovieSemanticMask";
import type { IAutoMovieDrawnFilmCameras } from "./IAutoMovieDrawnFilmCameras";

/**
 * One decoded pass of a sampled subject frame. AutoMovieRenderDrawSession.frame emits
 * records in requested pass order, using the same second, raster and film
 * camera for each; picture storage belongs to the caller.
 */
export interface IAutoMovieDrawnPass {
  /** Id of the pass requested for this picture. */
  pass: string;
  /** Owned decoded raster of this pass at the sampled second. */
  picture: IAutoMovieRasterImage;

  /** The draw page's findings and coverage from this sample, when supplied. */
  diagnostics?: IAutoMovieInspectionDiagnostics;

  /**
   * The cameras of a delivered beauty picture, one per composited layer;
   * absent from every other pass.
   */
  filmCameras?: IAutoMovieDrawnFilmCameras;

  /** What lies under each point asked of this pass, when any was. */
  picks?: readonly IAutoMovieInspectionPick[];

  /** Where each surface point tracked in this pass is, when any was. */
  tracked?: readonly IAutoMovieTrackedPoint[];

  /** What a whole-body pose pass did with each bound landmark, when any was. */
  landmarks?: readonly IAutoMovieWholeBodyLandmarkState[];

  /**
   * For the `mask` pass only: the semantic palette the page painted with, or
   * null when it painted the positional ramp; absent for every other pass.
   */
  semanticMask?: IAutoMovieSemanticMask | null;

  /** The subject's landmark set that a pose picture shows; absent without one. */
  landmarkSet?: IAutoMovieLandmarkSet;

  /** Paths of the drawn bodies the pass has no picture of, when there are any. */
  undrawn?: readonly string[];

  /**
   * How far each actor that speaks stands in the open sound of its body at this picture's
   * second, in the order of `IAutoMovieFilmSound.speakers`: 0 at rest and 1 in the
   * whole sound. Null where the shown play does not have the actor, or its body has no
   * such sound. Absent outside a delivery and in a film without a staged play.
   */
  voices?: readonly (number | null)[];
}
