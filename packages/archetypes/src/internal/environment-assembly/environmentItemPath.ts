/**
 * Report a JSON-style item path even for source keys containing spaces or
 * quotes.
 */
export function environmentItemPath(key: string): string {
  return `$input.items[${JSON.stringify(key)}]`;
}
