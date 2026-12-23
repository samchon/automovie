/**
 * Bytes from one column of an accessor element to the next.
 *
 * A matrix column starts on a four-byte boundary, so a short one is padded. A
 * scalar or a vector has one column and no padding.
 *
 * @reference Khronos glTF 2.0 specification, section 3.6.2.4 "Data Alignment".
 */
export function accessorColumnByteLength(
  bytes: number,
  rows: number,
  columns: number,
): number {
  const length: number = bytes * rows;
  return columns === 1 ? length : Math.ceil(length / 4) * 4;
}
