import type { IAutoMovieInspectionCamera } from "../camera/IAutoMovieInspectionCamera";

/** The cameras one delivered film picture was drawn through. */
export interface IAutoMovieDrawnFilmCameras {
  /**
   * The shot the picture shows most of, whose camera draws every other pass of
   * the second.
   */
  shown: IAutoMovieDrawnFilmCameras.ISource;

  /** The composited layers of positive weight, outgoing first. */
  layers: IAutoMovieDrawnFilmCameras.ILayer[];
}

/** Companion types of a film picture's cameras. */
export namespace IAutoMovieDrawnFilmCameras {
  /** One shot's applied projection at its own second. */
  export interface ISource {
    /** Index of the cut entry, or null without a cut. */
    entry: number | null;

    /** Id of the entry's shot, or null without a cut. */
    shot: string | null;

    /** Shot-local seconds, or the output second without a cut. */
    time: number;

    /** The applied matrices, at the delivered raster. */
    projection: IAutoMovieInspectionCamera.IProjectionIdentity;
  }

  /** One composited layer. */
  export interface ILayer extends ISource {
    /** Linear compositing weight, above 0. */
    weight: number;
  }
}
