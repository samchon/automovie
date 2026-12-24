const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));

/** Replace the sign, the exponent and the first 20 bits of the fraction of a number. */
export function withHighWord(x: number, high: number): number {
  WORD_VIEW.setFloat64(0, x, true);
  WORD_VIEW.setInt32(4, high, true);
  return WORD_VIEW.getFloat64(0, true);
}
