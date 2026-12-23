/** Big-endian 32-bit words; a negative value is stored in two's complement. */
export function writeMp4Words(...values: number[]): Buffer {
  const bytes: Buffer = Buffer.alloc(values.length * 4);
  for (const [index, value] of values.entries())
    bytes.writeUInt32BE(value >>> 0, index * 4);
  return bytes;
}
