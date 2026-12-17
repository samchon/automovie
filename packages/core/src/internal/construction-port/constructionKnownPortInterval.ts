/*
 * A finite positive interval must also have a representable span.
 */
export function constructionKnownPortInterval(
  domain: readonly [number, number],
): boolean {
  return domain[1] > domain[0];
}
