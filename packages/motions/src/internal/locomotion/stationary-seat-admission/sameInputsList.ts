export function sameInputsList<T>(
  p: readonly T[],
  q: readonly T[],
  equal: (p: T, q: T) => boolean,
): boolean {
  return p.length === q.length &&
    p.every((value: T, i: number): boolean => equal(value, q[i]!));
}
