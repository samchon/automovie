/** What the encoding has to know of one type of number array. */
export interface IPlainBufferKind {
  /** Bytes of one element. They are written from the lowest to the highest. */
  readonly width: number;

  /** Give the array that shows a buffer, or the buffer itself. */
  readonly create: (buffer: ArrayBuffer) => ArrayBuffer | ArrayBufferView;

  /**
   * Write one pattern for every value that is not a number, from one byte to another.
   * Absent for elements that always are numbers.
   */
  readonly settle?: (view: DataView, begin: number, end: number) => void;
}
