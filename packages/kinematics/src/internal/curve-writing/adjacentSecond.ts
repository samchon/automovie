/** Next representable second toward the upper or lower side. */
export function adjacentSecond(second: number, up: boolean): number {
  if (second === 0) return up ? Number.MIN_VALUE : -Number.MIN_VALUE;
  const value = Float64Array.of(second);
  const bits = new BigUint64Array(value.buffer);
  bits[0] = bits[0]! + (up === (second > 0) ? 1n : -1n);
  return value[0]!;
}
