import type { IAutoMovieProductionFrameRate } from "../../production/timeline/IAutoMovieProductionFrameRate";

/** Parameters for planning a lossless transparent PNG sequence wrapper. */
export interface IAutoMoviePlanAlphaWrapProps {
  /** Folder of the files `AutoMovieRenderMedia.describeFrames` names for this count. */
  frameDir: string;

  /** The `.mov` file written. */
  outputPath: string;

  /** Exact frames per second as a numerator/denominator pair. */
  frameRate: Readonly<IAutoMovieProductionFrameRate>;

  /** Frames in the sequence. */
  frameCount: number;
}
