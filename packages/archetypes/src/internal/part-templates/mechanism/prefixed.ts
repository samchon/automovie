/** The same table with a word before each of its names, as `roof` becomes `baseRoof`. */
export function prefixed<Value>(
  word: string,
  table: Readonly<Record<string, Value>>,
): Readonly<Record<string, Value>> {
  return Object.fromEntries(
    Object.entries(table).map(([name, value]) => [
      `${word}${name.charAt(0).toUpperCase()}${name.slice(1)}`,
      value,
    ]),
  );
}
