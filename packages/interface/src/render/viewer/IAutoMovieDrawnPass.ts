import type { AutoMovieInspectionShade } from "../inspection/AutoMovieInspectionShade";
import type { IAutoMovieInspectionDiagnostics } from "../inspection/IAutoMovieInspectionDiagnostics";
import type { IAutoMovieRasterImage } from "../scene/IAutoMovieRasterImage";
import type { IAutoMovieSemanticMask } from "../scene/IAutoMovieSemanticMask";
import type { IAutoMovieDrawnFilmCameras } from "./IAutoMovieDrawnFilmCameras";
import type { IAutoMovieDrawnMouth } from "./IAutoMovieDrawnMouth";

/**
 * One decoded pass of a sampled subject frame. AutoMovieRenderDrawSession.frame emits
 * records in requested pass order, using the same second, raster and film
 * camera for each; picture storage belongs to the caller.
 */
export interface IAutoMovieDrawnPass {
  /** Inspection shade or guide pass requested for this picture. */
  pass: AutoMovieInspectionShade;
  /** Owned decoded raster of this pass at the sampled second. */
  picture: IAutoMovieRasterImage;

  /** The draw page's findings and coverage from this sample, when supplied. */
  diagnostics?: IAutoMovieInspectionDiagnostics;

  /**
   * The cameras of a delivered beauty picture, one per composited layer;
   * absent from every other pass.
   */
  filmCameras?: IAutoMovieDrawnFilmCameras;

  /**
   * For the `mask` pass only: the semantic palette the page painted with, or
   * null when it painted the positional ramp; absent for every other pass.
   */
  semanticMask?: IAutoMovieSemanticMask | null;

  /**
   * The dialogue mouths the subject read for this picture's second, one per
   * actor; absent when the subject took no dialogue mouths.
   */
  mouths?: IAutoMovieDrawnMouth[];
}
