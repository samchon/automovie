const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));

/** Clear the low word of a number, so that the square of the rest is exact. */
export function highHalf(x: number): number {
  WORD_VIEW.setFloat64(0, x, true);
  WORD_VIEW.setInt32(0, 0, true);
  return WORD_VIEW.getFloat64(0, true);
}
