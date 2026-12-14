import type { IAutoMovieVector3 } from "@automovie/interface";

/** Mean and relative velocity harmonics at a fixed point. */
export interface IWindSpectrum {
  mean: IAutoMovieVector3;
  harmonics: readonly {
    amplitude: number;
    /** Rate at which phase decreases, radians per second. */
    rate: number;
    phase: number;
  }[];
}
