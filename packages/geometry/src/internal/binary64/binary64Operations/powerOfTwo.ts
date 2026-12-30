const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));

/**
 * Give two raised to a whole number from -1022 to 1023, exactly.
 *
 * It writes the exponent of the number itself, because `**` is left to each host.
 */
export function powerOfTwo(exponent: number): number {
  WORD_VIEW.setUint32(0, 0, true);
  WORD_VIEW.setInt32(4, (1023 + exponent) << 20, true);
  return WORD_VIEW.getFloat64(0, true);
}
