/** Whether a segment's stored vertices lie on the exact curve as built. */
export function solidCycleOn(
  curve: (v: number) => number,
  a: readonly [number, number],
  b: readonly [number, number],
): boolean {
  return curve(a[1]) === a[0] && curve(b[1]) === b[0];
}
