// Each synchronous read overwrites all eight bytes before reading them back.
const WORD: DataView = new DataView(new ArrayBuffer(8));

/** Read the IEEE 754 encoding in a fixed byte order. */
export function readBinary64Word(value: number): bigint {
  WORD.setFloat64(0, value);
  return WORD.getBigUint64(0);
}
