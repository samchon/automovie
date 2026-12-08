/*
 * Symbols that take no share: whitespace is handled apart; these are the
 * primary and secondary stress marks and the length mark.
 */
export const UNTIMED_PHONEME_MARKS: ReadonlySet<string> = new Set([
  "ˈ",
  "ˌ",
  "ː",
]);
