/**
 * Where one guide pass writes its frames inside a frame directory, as
 * `planGuidePassOutputs` plans it.
 *
 * Paths join the frame directory and the name
 * `AutoMovieRenderMedia.describeFrames` gives a PNG of that many frames.
 */
export interface IAutoMovieGuidePassOutput {
  /** Id of the pass these paths belong to. */
  pass: string;

  /** Path of the pass's frame 0. */
  firstFrame: string;

  /** Path of the pass's last frame, numbered `frameCount - 1`. */
  lastFrame: string;

  /** Ffmpeg `-i` pattern matching every frame of the pass. */
  inputPattern: string;
}
