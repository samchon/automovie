// Every access names the byte order of common hosts, so that a host of that
// order swaps no bytes and any other host still reads the same words.
const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));

/** Read the sign, the exponent and the first 20 bits of the fraction of a number. */
export function highWord(x: number): number {
  WORD_VIEW.setFloat64(0, x, true);
  return WORD_VIEW.getInt32(4, true);
}
