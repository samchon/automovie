/**
 * The frames over `[from, to)` between which nothing goes farther on the
 * picture than a share of its height, as seen through the subject's own
 * camera. A fast blow gets a frame wherever the source has one, a still shot
 * one every two seconds.
 *
 * Only a drawn subject can tell its movement before it is drawn. A video file
 * is sampled at an even rate in its place, with a finding.
 */
export interface IAutoMovieCaptureSamplingMovement {
  /** Frames chosen by movement. */
  kind: "movement";
  /** First second, inclusive, zero or more. */
  from: number;
  /** End second, exclusive, or null for the subject's end. */
  to: number | null;
  /**
   * The part of the picture's height a point may go between two frames.
   *
   * @exclusiveMinimum 0
   */
  share: number;
}
