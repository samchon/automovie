import { length } from "./length";

/*
 * The unit vector along `a`, or along `other` where `a` vanishes, or no length
 * where both do.
 */
export function limitSubdivisionRingUnit(
  a: readonly number[],
  other: readonly number[],
): number[] {
  const along: readonly number[] = length(a) > 0 ? a : other;
  const size: number = length(along);
  return size > 0 ? along.map((x: number): number => x / size) : [0, 0, 0];
}
