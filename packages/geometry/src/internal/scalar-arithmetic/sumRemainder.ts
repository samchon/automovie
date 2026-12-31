/** Low part of the finite rounded sum of two binary64 values (Knuth's TwoSum). */
export function sumRemainder(a: number, b: number, sum: number): number {
  const other = sum - a;
  return (a - (sum - other)) + (b - other);
}
