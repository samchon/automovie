/** Detached arithmetic job with a shared completion barrier. */
export interface ISyntheticPieceTask {
  readonly value: number;
  readonly progress: Int32Array;
}
