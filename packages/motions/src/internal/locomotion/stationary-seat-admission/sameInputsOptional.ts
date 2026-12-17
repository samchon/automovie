export function sameInputsOptional<T>(
  p: T | undefined,
  q: T | undefined,
  equal: (p: T, q: T) => boolean,
): boolean {
  return p === undefined || q === undefined ? p === q : equal(p, q);
}
