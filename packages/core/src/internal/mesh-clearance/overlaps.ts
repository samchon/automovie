/*
 * Inclusive overlap preserves boundary contacts and rejects only proven gaps.
 */
export function overlaps(a: number[], b: number[]): boolean {
  return a[0]! <= b[2]! && a[2]! >= b[0]! && a[1]! <= b[3]! && a[3]! >= b[1]!;
}
