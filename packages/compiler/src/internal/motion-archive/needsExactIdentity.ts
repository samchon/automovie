/** Legacy UTF-8 replaced every lone surrogate with U+FFFD, making both spellings ambiguous. */
export function needsExactIdentity(identity: string): boolean {
  return /[\ud800-\udfff\ufffd]/u.test(identity);
}
