import type { AutoMovieRecoveryPhotoSource } from "./AutoMovieRecoveryPhotoSource";

/**
 * One photo of a subject, with the observations marked on it.
 *
 * Observations a photo cannot see, such as an occluded landmark, are omitted.
 * The photo is read as a parallel projection at one scale: a subject far from
 * the camera keeps the perspective error of every reading small.
 */
export interface IAutoMovieRecoveryPhotoView {
  /**
   * The direction of the camera: the name of a view that the subject declares,
   * or the rotation from the subject's frame to the camera's in row-major
   * order. Camera axes point right, down and forward.
   */
  type: string | readonly number[];

  /** Known length on the photo that sets its own scale. */
  reference?: IAutoMovieRecoveryPhotoView.IReference;

  /** Landmark levels or points, at most one per landmark. */
  levels: IAutoMovieRecoveryPhotoView.ILevel[];

  /** Outline widths, at most one per section or measure. */
  widths: IAutoMovieRecoveryPhotoView.IWidth[];
}
export namespace IAutoMovieRecoveryPhotoView {
  /**
   * An object of known length lying in the subject's image plane and at the
   * subject's distance, which gives its photo a scale.
   */
  export interface IReference {
    /**
     * The object's true length, millimetres.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * The object's length on the photo, pixels.
     *
     * @exclusiveMinimum 0
     */
    pixels: number;
  }

  /** The place of a landmark on one photo. */
  export interface ILevel {
    /** Name of the landmark in the subject's distances. */
    landmark: string;

    /** Image row in pixels, increasing downward. */
    y: number;

    /** Image column in pixels. Omit it where only the row is known. */
    x?: number;

    /** Who placed it. */
    source: AutoMovieRecoveryPhotoSource;
  }

  /** The outline's horizontal extent at one section. */
  export interface IWidth {
    /**
     * A measure of the section, or the section's name. A named measure counts
     * only where the camera sees it.
     */
    field: string;

    /** Image column of the left edge in pixels. */
    left: number;

    /** Image column of the right edge in pixels, right of `left`. */
    right: number;

    /** Image row of both edges. The comparison with a surface needs it. */
    y?: number;

    /**
     * What the edges show: the subject's own surface (default), an envelope
     * such as clothing that contains it, or something unknown, which is left
     * out. An envelope bounds a width and never supplies one.
     */
    evidence?: "surface" | "envelope" | "unknown";

    /**
     * Largest outward error per edge of an envelope in pixels. Without it the
     * envelope bounds nothing.
     *
     * @minimum 0
     */
    edgeError?: number;

    /** Who placed the edges. */
    source: AutoMovieRecoveryPhotoSource;
  }
}
