/** The late reverberation of one room at one sample rate. */
export interface ILateTail {
  /** Length after the last source frame, where the level is 60 dB down. */
  readonly frames: number;

  /**
   * Add the tail of the interleaved source frames `first` to `last` to
   * `output`, as far as it reaches. A gain of 1 keeps the source's energy.
   */
  add(
    samples: Float32Array<ArrayBufferLike>, first: number, last: number, output: Float32Array<ArrayBufferLike>, gain: number,
  ): void;
}
