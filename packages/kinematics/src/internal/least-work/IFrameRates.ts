/** Bounds of a frame that is carried along links. */
export interface IFrameRates {
  /** Greatest length of its place and of its first to fourth rate, metres. */
  readonly place: Float64Array;

  /** Greatest length of its turn, which is 1, and of its first to fourth rate, radians. */
  readonly turn: Float64Array;
}
