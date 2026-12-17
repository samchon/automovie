/** Count the speakers declared by a WAVE channel mask. */
export function bitCount(value: number): number {
  let remaining: number = value >>> 0;
  let count: number = 0;
  while (remaining !== 0) {
    count += remaining & 1;
    remaining >>>= 1;
  }
  return count;
}
