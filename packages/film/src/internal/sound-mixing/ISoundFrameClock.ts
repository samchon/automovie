import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

/** Film clock consumed by sound frame calculations. */
export interface ISoundFrameClock {
  /** Film frames per second. */
  fps: number;
  /** Optional exact rational representation of the film rate. */
  frameRate?: IAutoMovieProductionFrameRate;
  /** Sample rate of the sound in hertz. */
  sampleRate: number;
}
