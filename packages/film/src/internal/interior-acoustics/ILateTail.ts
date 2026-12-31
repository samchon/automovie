import type { IAutoMovieWorkObserver } from "@automovie/interface";

/** The late reverberation of one room at one sample rate. */
export interface ILateTail {
  /** Length after the last source frame, where the level is 60 dB down. */
  readonly frames: number;

  /**
   * Add the tail of the interleaved source frames `from` to `to` to
   * `output`, as far as it reaches. A gain of 1 keeps the source's energy.
   */
  add(
    samples: Float32Array<ArrayBufferLike>, from: number, to: number, output: Float32Array<ArrayBufferLike>, gain: number,
    work?: IAutoMovieWorkObserver,
  ): void;
}
