import type { IAutoMoviePinholeCamera } from "./IAutoMoviePinholeCamera";

/**
 * The cameras of one output frame, as the film and its control channels were
 * drawn through them.
 *
 * Each camera is placed at the frame's own second. A film picture that
 * accumulates shutter samples also moves its camera around that second.
 */
export interface IAutoMovieControlRecordCamera {
  /**
   * Output frame index from 0, shared with the film's frame.
   *
   * @minimum 0
   * @multipleOf 1
   */
  index: number;

  /** Output second the frame was drawn at. */
  seconds: number;

  /**
   * The camera every control channel was drawn through: the shot the picture
   * shows most of. It exists also where a fade leaves the film picture black.
   */
  guide: IAutoMovieControlRecordCamera.ISource;

  /**
   * Cameras whose pictures the film composites, outgoing first. A dissolve has
   * two, and a fade's midpoint has none.
   */
  film: IAutoMovieControlRecordCamera.ILayer[];
}

/** Companion types of a frame's cameras. */
export namespace IAutoMovieControlRecordCamera {
  /** One shot's camera at its own second. */
  export interface ISource {
    /** Index of the cut entry the camera films, or null without a cut. */
    entry: number | null;

    /** Id of the entry's shot, or null without a cut. */
    shot: string | null;

    /** Shot-local seconds, or the output second without a cut. */
    time: number;

    /** The camera, delivery crop included, at the record's raster. */
    camera: IAutoMoviePinholeCamera;
  }

  /** One camera's share of the composited film picture. */
  export interface ILayer extends ISource {
    /**
     * Linear compositing weight, above 0.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    weight: number;
  }
}
