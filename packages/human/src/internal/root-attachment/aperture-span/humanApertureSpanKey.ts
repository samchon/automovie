/**
 * The key of the one hole the chains of a spanning opening leave their
 * cells in, apart from the holes keyed by chain name.
 *
 * @param opening The opening's name.
 */
export function humanApertureSpanKey(opening: string): string {
  return "opening:" + opening;
}
