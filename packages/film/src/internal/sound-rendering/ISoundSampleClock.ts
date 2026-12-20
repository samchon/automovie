import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

export interface ISoundSampleClock {
  readonly frameRate: IAutoMovieProductionFrameRate;
  readonly numerator: bigint;
  readonly denominator: bigint;
  at(frame: number): number;
}
