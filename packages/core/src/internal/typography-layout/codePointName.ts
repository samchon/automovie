/*
 * A code point as `U+XXXX` with the character beside it.
 */
export function codePointName(codePoint: number): string {
  return `U+${codePoint.toString(16).toUpperCase().padStart(4, "0")} "${String.fromCodePoint(codePoint)}"`;
}
