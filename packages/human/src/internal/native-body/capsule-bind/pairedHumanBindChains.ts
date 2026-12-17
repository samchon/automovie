/**
 * Pair the two sides of a skeletal capsule chain in stored-side order.
 * The bind resolves an apostrophe as reflection across the median plane.
 */
export function pairedHumanBindChains(
  chain: readonly string[],
): [string[], string[]] {
  return [[...chain], chain.map((datum: string): string => datum + "'")];
}
