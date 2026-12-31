import type { IAutoMovieWorkObserver } from "@automovie/interface";

/** The true peaks of a mix, linear amplitudes. */
export interface ITruePeaks {
  /** The largest absolute sample. */
  readonly samplePeak: number;

  /** The largest true peak of any frame. */
  readonly largest: number;

  /**
   * Read the peak of each frame that lies over a floor. A frame at or under it holds its peak or 0.
   * The caller must not change the array, which the next reading fills further.
   */
  readonly above: (floor: number, work?: IAutoMovieWorkObserver) => Float32Array;
}
