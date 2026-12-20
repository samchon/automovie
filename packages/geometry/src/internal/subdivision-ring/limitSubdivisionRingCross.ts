/*
 * The cross product `a x b`.
 */
export function limitSubdivisionRingCross(
  a: readonly number[],
  b: readonly number[],
): number[] {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ];
}
