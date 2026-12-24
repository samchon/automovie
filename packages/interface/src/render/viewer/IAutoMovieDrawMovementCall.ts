/**
 * One stretch of frames a host asks a draw page to choose from by their
 * movement through the subject's own camera, at the raster.
 *
 * A long film is asked for in stretches, each going on from the frame the one
 * before chose last. It crosses into the page as JSON, so it holds only plain
 * data.
 */
export interface IAutoMovieDrawMovementCall {
  /** Frames per second of the subject. */
  fps: number;

  /** The frame chosen last, before the first of `frames`. */
  chosen: number;

  /** The first and the last frame to judge, both included. */
  frames: [number, number];

  /** The part of the picture's height a point may go between two choices. */
  share: number;

  /** The most frames from one choice to the next. */
  stride: number;

  /** Raster width in pixels. */
  width: number;

  /** Raster height in pixels. */
  height: number;
}
