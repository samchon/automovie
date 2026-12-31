import type { IAutoMovieWorkObserver } from "@automovie/interface";

/** The discrete Fourier transform of one size, on two arrays of that length in place. */
export interface IFourier {
  readonly size: number;
  /** `X[k] = sum of x[n] exp(-2 pi i k n / size)`. */
  forward(re: Float64Array, im: Float64Array, work?: IAutoMovieWorkObserver): void;
  /** The transform that undoes `forward`. */
  inverse(re: Float64Array, im: Float64Array, work?: IAutoMovieWorkObserver): void;
}
