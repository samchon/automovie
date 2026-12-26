const DECIMAL: RegExp = /^\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?\s*$/u;

/** The decimal number that a text writes, or null for another text or one beyond the range of a double. */
export function finiteNumber(text: string): number | null {
  if (!DECIMAL.test(text)) return null;
  const value: number = Number(text);
  // The conversion of a long text can overflow.
  return Math.abs(value) === Infinity ? null : value;
}
