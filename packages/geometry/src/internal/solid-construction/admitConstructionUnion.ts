/** Unite two name sets. */
export function admitConstructionUnion(
  a: ReadonlySet<string>,
  b: ReadonlySet<string>,
): Set<string> {
  return new Set([...a, ...b]);
}
